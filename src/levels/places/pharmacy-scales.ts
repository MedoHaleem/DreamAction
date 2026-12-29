import { deal } from "../blows";
import type { Mortar } from "../foes/pestle";
import { type Beat, type Floor, flatGap, type Foe, type Gift, type Orders, type Wall, type World } from "../world";
import { comes, DOOR, floor, hang, hasBegun, isDone, isOn, isShot, room, roundWall, says, type Section, shooting, takeDown, wall } from "./pharmacy-common";
import { metres, PART } from "./pharmacy-way";

/** The great scales: two brass pans as wide as rooms, hung from one beam. Whom he lures onto one, he can throw over with a shot at the amber catch in the middle of it. Behind them runs the passage of those who worked here. */

export const SCALES_BEAT = { weighed: "weighed", dispenser: "the dispenser", windows: "behind the windows" } as const;
export const SCALES = { x: 25, z: 0, r: 10.4, pieces: 40, beam: 4.3, catch: { x: 25, y: 3.7, z: 0 }, weights: [{ x: 22.4, z: 3.6, r: 0.65, high: 1.9 }, { x: 29.8, z: -5.6, r: 0.8, high: 2.3 }], doors: [{ heading: -0.393, half: 0.12 }, { heading: -1.178, half: 0.12 }] } as const;
export const PANS = [{ x: 28.6, z: 2.7, r: 2.7 }, { x: 21.4, z: -2.7, r: 2.7 }] as const;
/** The champion takes this share of every shot. A pan that falls costs it `points`, of which its bowl keeps off half, and leaves its eye open for a while. */
export const CHAMPION = { guard: 0.64, points: 45, again: 8, tips: 1.6 } as const;
/** The passage: its desk under the windows, and the metre at which the tube flickers. */
export const PASSAGEWAY = { x0: 10, x1: 13.4, z0: 8.4, z1: 38, door: [34.5, 37.5], flickers: 25 } as const;

export interface Scales {
  /** The catch while it lies bare, and the pan it holds, seconds until the next, and for each pan the seconds since it fell. */
  amber: number | null;
  pan: number;
  wait: number;
  tips: (number | null)[];
  /** How far down each pan is pressed by whoever stands on it, 0..1. */
  sinks: number[];
}

const floors: readonly Floor[] = [
  floor(19.4, 22.6, 7.6, 16.1), { shape: "ring", x: SCALES.x, z: SCALES.z, r0: 0, r1: SCALES.r, y: 0 }, floor(10, 17.5, 2, 8.5), floor(PASSAGEWAY.x0, PASSAGEWAY.x1, PASSAGEWAY.z0, PASSAGEWAY.z1), floor(9.3, 10.1, 34.5, 37.5),
];
const walls: readonly Wall[] = [
  ...room([19.4, 22.6, 9.8, 15.7], { z0: [[19.4, 22.6]], z1: [[19.4, 22.6]] }),
  ...roundWall(SCALES, SCALES.r, SCALES.pieces, SCALES.doors), ...SCALES.weights.map(({ x, z, r, high }): Wall => ({ shape: "post", x, z, r, low: 0, high })),
  wall(9.7, 14.9, 1.7, 2), wall(9.7, 10, 2, 8.4), wall(13.4, 16.7, 5.9, 8.7), wall(14.6, 14.9, 2, 8.4, DOOR, { id: "scales door" }),
  wall(PASSAGEWAY.x1, PASSAGEWAY.x1 + 0.3, 8.7, 38.3), wall(9.4, 13.7, 38, 38.3), wall(9.4, 10, 8.4, 34.4, 1), wall(9.4, 10, 37.5, 38), wall(9.4, 10, 34.5, 37.5, 6, { low: DOOR }),
  wall(9.45, 9.75, 34.5, 37.5, DOOR, { id: "staff door" }),
];
const gifts: readonly Gift[] = [{ what: "heart", x: 20, y: 0, z: 12.4 }, { what: "heart", x: 12.7, y: 0, z: 20 }, { what: "star", x: 12.7, y: 0, z: 29 }];

const s = (x: number, z: number): number => metres("lab", x, z);
const beats: readonly Beat[] = [
  { id: SCALES_BEAT.weighed, part: PART.scales, at: s(21, 13.6), idea: "Two brass pans as wide as rooms, hung from one beam. On the far one lies one small white packet, and it lies heavier than he does.", says: "One small packet outweighs you. Step onto the scales.", until: { reach: s(22, 7.6) } },
  {
    id: SCALES_BEAT.dispenser, part: PART.scales, after: SCALES_BEAT.weighed, idea: "The champion: a Pestle that stands more than any other. Lured onto a pan it is his: he shoots the amber catch of the beam, and the pan throws it over and leaves its eye open.",
    says: "Lure it onto a brass pan, then shoot the amber catch!", most: 6, first: { adds: ["jar door"] }, then: { removes: ["scales door"] },
    comes: [comes("pestle", 25.6, -6, { own: { puffs: 3 } }), comes("blister", 32, 2.4, { after: 2 }), comes("blister", 18.4, -4.6, { after: 4.5 }), comes("cloche", 24, 7.6, { after: 8 }), comes("clacker", 32, -4.6, { after: 12 })],
  },
  {
    id: SCALES_BEAT.windows, part: PART.windows, at: s(11.6, 9), idea: "The passage of those who worked here: a warm lamp, tea in a glass, his stamped prescription in the tray. Low windows look into the hall. The tube flickers once, and they all look at him.",
    says: "Staff only—your stamped prescription is waiting in the tray.", until: { reach: s(11.6, 33.4) }, then: { removes: ["staff door"] },
  },
];

const create = (): Scales => ({ amber: null, pan: 0, wait: 0, tips: [null, null], sinks: [0, 0] });
const champion = (w: World): Foe<Mortar> | undefined => w.foes.find((foe) => foe.who === "pestle" && foe.beat === SCALES_BEAT.dispenser);
const isOver = (pan: (typeof PANS)[number], at: { x: number; z: number }): boolean => flatGap(pan, at) < pan.r;

function step(w: World, own: Scales, dt: number): void {
  if (w.part === PART.windows && hasBegun(w, SCALES_BEAT.windows) && !isDone(w, SCALES_BEAT.windows) && w.hero.z > PASSAGEWAY.flickers && !w.flags.has("they look")) {
    w.flags.add("they look");
    says(w, "light flickers", { x: 11.6, y: 3, z: w.hero.z + 2 }, 1.2);
    says(w, "heads turn", { x: 6, y: 1.6, z: w.hero.z }, 1.2);
  }
  if (w.part !== PART.scales) return;
  const big = champion(w);
  own.tips = own.tips.map((t) => (t === null || t > CHAMPION.tips ? null : t + dt));
  PANS.forEach((pan, i) => {
    const goal = big && isOver(pan, big) ? 1 : isOver(pan, w.hero) ? 0.25 : 0;
    own.sinks[i] = own.sinks[i]! + (goal - own.sinks[i]!) * Math.min(1, dt * 5);
  });
  if (big) big.guard ??= CHAMPION.guard;
  const over = big && big.mood !== "rise" ? PANS.findIndex((pan) => isOver(pan, big)) : -1;
  if (isShot(w, own.amber)) {
    const { x, z } = PANS[own.pan]!;
    own.tips[own.pan] = 0;
    [own.amber, own.wait] = [null, CHAMPION.again];
    says(w, "catch breaks", SCALES.catch, 1.3);
    says(w, "pan falls", { x, z }, 1.6);
    if (!big || !isOver(PANS[own.pan]!, big)) return;
    // It lies as it does when somebody has hit its eye: open, and in its own powder.
    if (big.own.down === null) big.own.cracked = true;
    deal(w, big, "trap", { points: CHAMPION.points / (big.guard ?? 1) });
    return;
  }
  own.wait = Math.max(0, own.wait - dt);
  const may = isOn(w, SCALES_BEAT.dispenser) && over >= 0 && own.wait === 0;
  if (own.amber !== null && (!may || over !== own.pan)) {
    takeDown(w, own.amber);
    own.amber = null;
  }
  if (!may || own.amber !== null) return;
  own.pan = over;
  own.amber = hang(w, "catch", SCALES.catch, { health: 10, r: 0.38 });
  says(w, "catch creaks", SCALES.catch, 0.8);
}
/** The catch goes before everything, as long as nobody is about to strike. */
function pilot(w: World, own: Scales, orders: Orders): Orders | null {
  if (own.amber === null || orders.dodge || w.part !== PART.scales) return null;
  if (w.foes.some((foe) => foe.who === "blister" && flatGap(foe, w.hero) < 4)) return null;
  const seen = shooting(w, orders, SCALES.catch);
  return { ...seen, weapon: null };
}
export const scales: Section<Scales> = { floors, walls, movers: {}, gifts, beats, create, step, pilot };
