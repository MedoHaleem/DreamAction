import type { Orders } from "../../arena/banisher";
import { type Beat, clamp, type Floor, type FloorBox, type Gift, hurt, layZone, type Leap, type Pose, smooth, type Wall, type World } from "../world";
import { aboard, block, deck, post, slopeX } from "./bridge-build";
import { type BridgeOwn, PART, say, WATER } from "./bridge-plan";
import { at } from "./bridge-way";

/**
 * Three barges on the river, between the torn road and the mud of the town's bank. Two rise and sink against each other, and
 * can be leaped between only while they pass; the serpent leans on the third and presses it under.
 *
 * Movers: `barge-1`, `barge-2`, up and down. The third is `own.barges.floor`, which changes in every step; its name is `barge-3`.
 * Leaps: `to-winch` comes and goes with the swell; `to-third` comes once the Diver has fallen.
 * It says: `barges-level` when the gap can be leaped, `barge-leans` as the coil comes over the stern, `barge-sinks`, `barge-back`.
 */

export const BARGE = { y: -0.9, swing: 0.45, every: 9, level: 0.5 } as const;
export const COAL_BARGE = { x0: 13, x1: 28, z0: 65.5, z1: 74.5 } as const;
export const WINCH_BARGE = { x0: 19.5, x1: 29.5, z0: 44.3, z1: 62.4 } as const;
export const THIRD_BARGE = { x0: 20.5, x1: 27.5, z0: 26.5, z1: 41.4 } as const;
export const COAL_POSE: Pose = { x: 20.5, y: 0, z: 70, turn: 0 };
export const WINCH_POSE: Pose = { x: 24.5, y: 0, z: 53.35, turn: 0 };
/** Seconds after he has come aboard: it comes to lie, its stern is wholly under, and the barge goes down. */
export const LEANS = { from: 0.7, under: 5, sinks: 8.5, back: 2.4, stern: 2.3, bow: 0.4, casks: [1.3, 2.3, 3.3], damage: 8, every: 0.8 } as const;
/** What stands on the two decks: heaps of coal, the winch house, and what a hook can catch on. */
export const ON_COAL = [block(15.2, 21.6, 72, 74.3, BARGE.y, 0.5, "coal"), block(16.4, 21.4, 65.7, 67.6, BARGE.y, 0.35, "coal"), post(26.9, 73.4, 0.3, BARGE.y, 0.1, "bollard")] as const;
export const ON_WINCH = [
  block(22.2, 25.4, 51.6, 55.2, BARGE.y, 1.7, "winch-house"), post(20.6, 60.6, 0.3, BARGE.y, 0.1, "bollard"), post(20.6, 47, 0.3, BARGE.y, 0.1, "bollard"), post(28.6, 46.4, 0.3, BARGE.y, 0.1, "bollard"),
  block(20.1, 21.5, 56.4, 57.8, BARGE.y, 0.2, "crate"), block(27.2, 28.8, 59.8, 61.2, BARGE.y, 0.1, "crate"),
] as const;

const { x0, x1, z0, z1 } = THIRD_BARGE;
export const THIRD: FloorBox = deck(x0, x1, z0, z1, BARGE.y, { id: "barge-3", tag: "barge", rise: 0 });

export const bargeFloors: readonly Floor[] = [
  slopeX(4.9, 13.2, 68.6, 72, 0, BARGE.y),
  aboard("barge-1", COAL_POSE, deck(COAL_BARGE.x0, COAL_BARGE.x1, COAL_BARGE.z0, COAL_BARGE.z1, BARGE.y, { tag: "barge" })),
  aboard("barge-2", WINCH_POSE, deck(WINCH_BARGE.x0, WINCH_BARGE.x1, WINCH_BARGE.z0, WINCH_BARGE.z1, BARGE.y, { tag: "barge" })),
  THIRD,
];
export const bargeWalls: readonly Wall[] = [...ON_COAL.map((wall) => aboard("barge-1", COAL_POSE, wall as Wall)), ...ON_WINCH.map((wall) => aboard("barge-2", WINCH_POSE, wall as Wall))];
export const bargeMovers: Readonly<Record<string, Pose>> = { "barge-1": COAL_POSE, "barge-2": WINCH_POSE };
export const bargeLeaps: readonly Leap[] = [
  { id: "to-winch", from: { x: 25, y: BARGE.y, z: 65.9 }, to: { x: 25, y: BARGE.y, z: 61.7 }, wide: 2.4, lasts: 0.75 },
  { id: "to-third", from: { x: 24, y: BARGE.y, z: 44.7 }, to: { x: 24, y: BARGE.y, z: 40.8 }, wide: 2.6 },
  { from: { x: 24, y: -0.5, z: 26.9 }, to: { x: 24, y: -1.3, z: 23.6 }, wide: 3.4 },
];
export const bargeGifts: readonly Gift[] = [];
export const bargeBeats: readonly Beat[] = [
  { id: "no-way-over", part: PART.barges, at: at("torn"), idea: "The deck is torn, and the girder that should carry him hangs five metres above the gap. The last wave has taken the left railing along: a gangway lies there, down to the barges.", says: "The road ends here—take the gangway down to the barges.", until: { reach: at("coal", -2) } },
  { id: "barges-breathe", part: PART.barges, after: "no-way-over", at: at("coal", 1), idea: "Two barges rise and sink with the swell, one up while the other is down: the gap can be leaped only while they pass each other.", says: "Time your jump for the moment both decks draw level.", until: { reach: at("winch", 0.5) } },
  { id: "first-hook", part: PART.barges, after: "barges-breathe", at: at("winch", 0.6), idea: "A Diver climbs out of the river, for ten seconds alone, on a deck with one winch house in the middle; then two small ones follow its wet prints over the edge.", says: "Heavy iron boots scrape onto the deck—and more follow.", comes: [{ who: "diver", x: 21.6, y: BARGE.y, z: 48.6, after: 0.8 }, { who: "cloche", x: 27.6, y: BARGE.y, z: 48, after: 10 }, { who: "cloche", x: 21.4, y: BARGE.y, z: 53, after: 12 }], then: { adds: ["to-third"] } },
  { id: "pressed-down", part: PART.barges, after: "first-hook", at: at("third"), idea: "A coil lays itself over the stern of the third barge, as one leans on a table, and presses it under: uphill to the bow, and off.", says: "A coil is dragging the stern under—sprint uphill and leap!", until: { reach: at("strand", -3) } },
];

export interface BargesOwn {
  /** The deck of the third barge, which tips; seconds since he came aboard, or null; and seconds since it went down. */
  floor: FloorBox;
  leans: number | null;
  gone: number | null;
  /** Seconds until the water hurts him again, and whether the two decks are level just now. */
  bites: number;
  level: boolean;
}
export const bargesOwn = (): BargesOwn => ({ floor: { ...THIRD }, leans: null, gone: null, bites: 0, level: false });

export function moveBarges(w: World<BridgeOwn>, dt: number): void {
  const { hero, own } = w;
  const { barges } = own;
  const swell = Math.sin((w.dream / BARGE.every) * Math.PI * 2);
  w.movers["barge-1"]!.now.y = swell * BARGE.swing;
  w.movers["barge-2"]!.now.y = -swell * BARGE.swing;
  if (w.part !== PART.barges) return;
  const level = Math.abs(swell) < BARGE.level;
  if (level !== barges.level) {
    barges.level = level;
    if (level) say(w, "barges-level", { x: 25, y: BARGE.y, z: 64 });
  }
  if (level) w.off.delete("to-winch");
  else w.off.add("to-winch");
  // Whoever falls comes out on the deck that he left.
  if (hero.on?.mover === "barge-1" || hero.on?.mover === "barge-2") hero.steady = { x: hero.x, y: hero.y, z: hero.z, yaw: hero.yaw };
  leans(w, dt);
}

function leans(w: World<BridgeOwn>, dt: number): void {
  const { hero, own: { barges } } = w;
  const { floor } = barges;
  const aboard_ = hero.on === floor;
  if (barges.gone !== null) {
    if ((barges.gone += dt) < LEANS.back) return;
    Object.assign(barges, { gone: null, leans: null });
    Object.assign(floor, { y: BARGE.y, rise: 0 });
    w.off.delete("barge-3");
    say(w, "barge-back", { x: 24, y: BARGE.y, z: 34 });
    return;
  }
  if (barges.leans === null) {
    if (!aboard_) return;
    barges.leans = 0;
    say(w, "barge-leans", { x: 24, y: BARGE.y, z: 41 });
  }
  const was = barges.leans;
  const t = (barges.leans += dt);
  const k = smooth(LEANS.from, LEANS.under, t);
  const down = smooth(LEANS.sinks - 1.4, LEANS.sinks, t) * 1.6;
  Object.assign(floor, { y: BARGE.y + LEANS.bow * k - down, rise: -(LEANS.bow + LEANS.stern) * k });
  // Casks break loose at the bow and come down the deck: beside them there is room.
  LEANS.casks.forEach((when, i) => {
    if (was >= when || t < when) return;
    layZone(w, null, { x: clamp(hero.x, x0 + 1, x1 - 1), y: -2.2, z: z0 + 2 + i }, { kind: "cask", hw: 0.7, hd: 0.7, warn: 0.6, lasts: 1.5, damage: LEANS.damage, tall: 2.6, vz: 7, push: 3 });
  });
  barges.bites = Math.max(0, barges.bites - dt);
  if (aboard_ && hero.y < WATER - 0.2) {
    hero.slowed = Math.min(hero.slowed, 0.7);
    if (barges.bites === 0 && hurt(w, LEANS.damage, { x: hero.x, z: hero.z + 1 })) barges.bites = LEANS.every;
  }
  if (t < LEANS.sinks) return;
  w.off.add("barge-3");
  barges.gone = 0;
  say(w, "barge-sinks", { x: 24, y: WATER, z: 36 });
}

/** Casks come straight down: a step aside, and on uphill. */
export function pilotBarges(w: World<BridgeOwn>, draft: Orders): Orders | null {
  if (w.hero.on !== w.own.barges.floor) return null;
  const cask = w.zones.find(({ kind, z }) => kind === "cask" && z < w.hero.z + 0.5);
  const aside = cask && Math.abs(cask.x - w.hero.x) < 1.3 ? (w.hero.x > (x0 + x1) / 2 ? -1 : 1) : 0;
  // He looks along -z, and +x lies to his right.
  const yaw = Math.PI;
  return { ...draft, yaw, ahead: 1, right: aside * 0.9, aim: false, fire: false, dodge: false };
}
