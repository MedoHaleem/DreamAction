import { deal, fell } from "../blows";
import { kindOf } from "../bars";
import { type Beat, clamp, type Floor, flatGap, type Foe, type Gift, type Orders, sees, smooth, type Wall, type World } from "../world";
import { walk } from "../ground";
import { carried, comes, DOOR, floor, goingTo, hang, hasBegun, isCalm, isDone, isOn, isShot, room, says, type Section, set, still, takeDown, those, wall } from "./pharmacy-common";
import { metres, PART } from "./pharmacy-way";

/**
 * He seeks: from here on it is he who moves the shelves. The rolling archive has two banks of stacks with one gap in each,
 * which goes to another place when he shoots the hand wheel; whoever is in it then, stays there. Behind it stand shelves
 * three floors high, and two stairs on rails, held by amber brakes.
 */

export const STACKS_BEAT = { asks: "prescription, please", wheel: "turn the wheel", misfiled: "misfiled", stairs: "the rolling stairs", reader: "reader on the top shelf" } as const;

/** `home` is the gap that the way leads through, `other` the one that it goes to in turn. */
export const ARCHIVE = { x0: 14, x1: 40, z0: 87, z1: 101.4, thick: 2.85, gap: 3, count: 4, high: 4.6, speed: 2.2 } as const;
export const BANKS = [
  { name: "a", x0: 18, x1: 25.4, home: 1, other: 3, wheel: { x: 17.2, y: 1.5, z: 94.6 } },
  { name: "b", x0: 29.2, x1: 36.6, home: 3, other: 1, wheel: { x: 28.7, y: 1.5, z: 94.2 } },
] as const;
const AGAIN = 4.2;
export const stackNames = BANKS.flatMap(({ name }) => Array.from({ length: ARCHIVE.count }, (_, k) => `stack ${name}${k + 1}`));
/** The middle of a gap, and where a stack stands for it; without one they stand evenly, and nobody fits between them. */
export const gapAt = (gap: number): number => ARCHIVE.z0 + ARCHIVE.thick * gap + ARCHIVE.gap / 2;
export const stackAt = (k: number, gap: number | null): number =>
  ARCHIVE.z0 + ARCHIVE.thick * (k + 0.5) + (gap === null ? (ARCHIVE.gap / (ARCHIVE.count + 1)) * (k + 1) : k >= gap ? ARCHIVE.gap : 0);

/** The two stairs: where each stands at first and where it has to go, its foot, and its brake. */
export const LADDERS = { x0: 40, x1: 52, z0: 74.5, z1: 102, ledges: [{ y: 2.5, z0: 83, z1: 89 }, { y: 5, z0: 74.5, z1: 79 }], half: 1.2, long: 6, rise: 2.5, speed: 1.7 } as const;
export const STAIRS = [
  { from: 50.4, to: 46, y: 0, z: 92, brake: { x: 50.4, y: 1.5, z: 95.4 } },
  { from: 50.2, to: 43, y: 2.5, z: 82, brake: { x: 50.2, y: 4, z: 85.4 } },
] as const;
export const stairNames = ["stair 1", "stair 2"] as const;

interface Bank {
  gap: number | null;
  /** Where its stacks are just now, and whether they roll. */
  at: number[];
  rolls: boolean;
  amber: number | null;
  wait: number;
}
export interface Stacks {
  banks: Bank[];
  /** The door in the wall of the store, 0 shut, 1 open, and seconds since he was asked for his paper. */
  door: number;
  asked: number | null;
  stairs: { at: number; loose: boolean; amber: number | null }[];
}

const floors: readonly Floor[] = [
  floor(9.3, 14.1, 92.9, 95.9), floor(ARCHIVE.x0, ARCHIVE.x1, ARCHIVE.z0, ARCHIVE.z1),
  floor(LADDERS.x0 - 0.1, LADDERS.x1, 89, LADDERS.z1),
  ...LADDERS.ledges.map(({ y, z0, z1 }) => floor(LADDERS.x0, LADDERS.x1, z0, z1, { y })),
  ...stairNames.map((mover): Floor => ({ shape: "box", mover, x: 0, z: 0, hw: LADDERS.half, hd: LADDERS.long / 2 + 0.05, turn: Math.PI, y: 0, rise: LADDERS.rise })),
  floor(44.4, 47.6, 70.9, 74.6, { y: 5 }),
];
const rail = (x0: number, x1: number, z: number, y: number): Wall => wall(x0, x1, z - 0.05, z + 0.05, y + 1, { low: y, see: true });
const walls: readonly Wall[] = [
  ...room([9.4, 14, 92.9, 95.9], { x0: [[92.9, 95.9]], x1: [[92.9, 95.9]] }),
  ...room([ARCHIVE.x0, ARCHIVE.x1, ARCHIVE.z0, ARCHIVE.z1], { x0: [[92.9, 95.9]], x1: [[95.4, 98.7]] }),
  carried("archive door", 0.2, 1.55, DOOR + 0.3), wall(40, 40.3, 95.4, 98.7, DOOR, { id: "archive gate" }),
  ...stackNames.map((name) => carried(name, (BANKS[0].x1 - BANKS[0].x0) / 2, ARCHIVE.thick / 2 - 0.02, ARCHIVE.high)),
  ...BANKS.map(({ wheel }): Wall => ({ shape: "post", x: wheel.x, z: wheel.z, r: 0.14, low: 0, high: 1.2 })),
  ...room([LADDERS.x0 + 0.3, LADDERS.x1, LADDERS.z0, LADDERS.z1], { x0: [[95.4, 98.7]] }, { high: 9.4 }).filter(({ z }) => z > LADDERS.z0),
  wall(40, 44.4, 74.2, 74.5, 9.4), wall(47.6, 52.3, 74.2, 74.5, 9.4), wall(44.4, 47.6, 74.2, 74.5, 4.9), wall(44.4, 47.6, 74.2, 74.5, 9.4, { low: 5 + DOOR }),
  // Shelves full to the top under the ledges, and between them where nobody walks.
  wall(LADDERS.x0, LADDERS.x1, LADDERS.ledges[0].z0, LADDERS.ledges[0].z1 - 0.1, 2.42), wall(LADDERS.x0, LADDERS.x1, 79, 83, 2.2), wall(LADDERS.x0, LADDERS.x1, LADDERS.z0, 79 - 0.1, 4.92),
  rail(LADDERS.x0, 44.7, 89, 2.5), rail(47.3, LADDERS.x1, 89, 2.5), rail(LADDERS.x0, 41.7, 79, 5), rail(44.3, LADDERS.x1, 79, 5),
  ...stairNames.flatMap((mover) => [1, 2, 3, 4].map((i): Wall => ({ shape: "box", mover, x: 0, z: 3 - 6 * ((i + 0.5) / 5), hw: LADDERS.half, hd: 0.6, low: 0, high: (LADDERS.rise * i) / 5 - 0.06 }))),
  ...room([44.4, 47.6, 71, 74.5], { z0: [[44.4, 47.6]], z1: [[44.4, 47.6]] }, { y: 5, high: 4 }), wall(44.4, 47.6, 74.1, 74.4, 5 + DOOR, { id: "ladder gate", low: 5 }),
];

const gifts: readonly Gift[] = [{ what: "star", x: 50.6, y: 2.5, z: 84 }, { what: "heart", x: 49.8, y: 5, z: 76.4 }];

const s = (x: number, z: number, y = 0): number => metres("seeks", x, z, y);
const beats: readonly Beat[] = [
  {
    id: STACKS_BEAT.asks, part: PART.aisle, at: metres("front", 0, 92.8), after: "the aisle narrows", idea: "A grille is down before the belts, and behind it the way on is seen. He has no prescription; a shelf at his side rolls away: that is where they are kept.",
    says: "No prescription? Check the rolling shelves to the side.", until: { reach: s(4, 94.4) },
  },
  {
    id: STACKS_BEAT.wheel, part: PART.stacks, at: s(14.6, 94), idea: "Stacks on rails with one gap between them. A shot at an amber hand wheel makes them roll: from here on it is he who moves the shelves.",
    says: "Filed under M. Shoot the amber wheel to shift the stacks.", until: { flag: "stacks part" },
  },
  {
    id: STACKS_BEAT.misfiled, part: PART.stacks, at: s(26.4, 91.35), after: STACKS_BEAT.wheel, idea: "They come through whatever gap is open. He shoots the wheel while they are in it, and the stacks close on them.",
    says: "Trap them in the gap—spin the wheel to crush them!", most: 6, then: { removes: ["archive gate"] },
    comes: [comes("queuer", 38.4, 97.2), comes("queuer", 38.4, 90, { after: 0.8 }), comes("clacker", 15.4, 98.6, { after: 2.5 }), comes("queuer", 38.4, 99.6, { after: 3.5 }), comes("clacker", 15.4, 89.4, { after: 6 }), comes("blister", 38.4, 93, { after: 7 })],
  },
  {
    id: STACKS_BEAT.stairs, part: PART.stacks, at: s(41.8, 97.2), after: STACKS_BEAT.misfiled, first: { adds: ["archive gate"] }, idea: "Shelves three floors high. Two stairs on rails, each held by an amber brake: shoot it, and the stair rolls to where it meets the next ledge.",
    says: "Shoot the amber brakes to roll the stairs into place.", until: { flag: "stairs rolled" },
  },
  {
    id: STACKS_BEAT.reader, part: PART.stacks, at: s(46, 90, 2.1), after: STACKS_BEAT.misfiled, idea: "The Phoropter reads from the uppermost ledge, over his head, and shelves full of cartons are all that keeps its light off him.",
    says: "Read the top line—keep the cartons between you and its glare!", then: { removes: ["ladder gate"] }, comes: [comes("phoropter", 49, 76.8, { y: 5 }), comes("queuer", 41.4, 86.8, { y: 2.5, after: 1 }), comes("queuer", 51, 88, { y: 2.5, after: 2.5 })],
  },
];

function placeAll(w: World, own: Stacks): void {
  set(w, "archive door", 9.25, 0, 94.4 - 3.2 * smooth(0, 1, own.door));
  BANKS.forEach(({ name, x0, x1 }, i) => own.banks[i]!.at.forEach((z, k) => set(w, `stack ${name}${k + 1}`, (x0 + x1) / 2, 0, z)));
  STAIRS.forEach(({ y, z }, i) => set(w, stairNames[i]!, own.stairs[i]!.at, y, z));
}
function create(w: World): Stacks {
  const past = (beat: string): boolean => isDone(w, beat);
  const gaps = [past(STACKS_BEAT.wheel) ? BANKS[0].home : null, past(STACKS_BEAT.misfiled) ? BANKS[1].home : null];
  const own: Stacks = {
    banks: gaps.map((gap) => ({ gap, at: Array.from({ length: ARCHIVE.count }, (_, k) => stackAt(k, gap)), rolls: false, amber: null, wait: 0 })),
    door: past(STACKS_BEAT.asks) && w.part <= PART.stacks ? 1 : 0, asked: null,
    stairs: STAIRS.map(({ from, to }) => ({ at: past(STACKS_BEAT.stairs) ? to : from, loose: past(STACKS_BEAT.stairs), amber: null })),
  };
  placeAll(w, own);
  return own;
}

const within = ({ x }: { x: number }, { x0, x1 }: { x0: number; x1: number }, more = 0): boolean => x > x0 - more && x < x1 + more;
/** Whoever is between two stacks that meet. */
function crush(w: World, bank: Bank, i: number): void {
  for (const foe of [...w.foes]) {
    if (!within(foe, BANKS[i]!) || foe.z < ARCHIVE.z0 || foe.z > ARCHIVE.z1 || foe.y > 1) continue;
    const half = ARCHIVE.thick / 2;
    const before = Math.max(ARCHIVE.z0, ...bank.at.filter((z) => z < foe.z).map((z) => z + half));
    const behind = Math.min(ARCHIVE.z1, ...bank.at.filter((z) => z >= foe.z).map((z) => z - half));
    if (behind - before > kindOf(foe).tune.radius * 2 + 0.25) continue;
    says(w, "stacks crush", foe, 1.4);
    if (kindOf(foe).tune.heavy) deal(w, foe, "trap", { points: 70 });
    else fell(w, foe, true, "shot");
  }
}
/** Those who do not see him look for the gap that is open. */
function leads(w: World, foe: Foe, own: Stacks, dt: number): void {
  if (foe.mood !== "chase" || sees(w, foe, w.hero)) return;
  const way = Math.sign(w.hero.x - foe.x);
  const i = BANKS.findIndex((bank) => (way > 0 ? foe.x < bank.x1 && w.hero.x > bank.x0 : foe.x > bank.x0 && w.hero.x < bank.x1));
  const { gap } = own.banks[i] ?? { gap: null };
  if (gap === null) return;
  const off = gapAt(gap) - foe.z;
  const { radius, tall, speed } = kindOf(foe).tune;
  foe.lost = 0;
  if (Math.abs(off) > 0.4) walk(w, foe, within(foe, BANKS[i]!, 0.6) ? 0 : -way * 0.5, Math.sign(off) * speed, radius, tall, dt);
  else walk(w, foe, way * speed, 0, radius, tall, dt);
}

function moveBanks(w: World, own: Stacks, dt: number): void {
  own.banks.forEach((bank, i) => {
    const plan = BANKS[i]!;
    const goals = bank.at.map((_, k) => stackAt(k, bank.gap));
    const was = bank.rolls;
    bank.rolls = false;
    bank.at = bank.at.map((z, k) => {
      const left = goals[k]! - z;
      if (Math.abs(left) > 0.001) bank.rolls = true;
      return z + clamp(left, -ARCHIVE.speed * dt, ARCHIVE.speed * dt);
    });
    if (bank.rolls) crush(w, bank, i);
    else if (was) says(w, "stacks stand", { x: (plan.x0 + plan.x1) / 2, z: 94 });
    const roll = (gap: number): void => {
      bank.gap = gap;
      bank.wait = AGAIN;
      says(w, "stacks roll", { x: (plan.x0 + plan.x1) / 2, z: 94 }, 1.2);
    };
    if (isShot(w, bank.amber)) {
      bank.amber = null;
      says(w, "wheel turns", plan.wheel, 1.2);
      roll(bank.gap === plan.home ? plan.other : plan.home);
      if (i === 0) w.flags.add("stacks part");
      return;
    }
    bank.wait = Math.max(0, bank.wait - dt);
    const wants = i === 0 ? isOn(w, STACKS_BEAT.wheel) : isOn(w, STACKS_BEAT.misfiled);
    // Nobody rolls them while he is between them himself.
    const may = wants && !bank.rolls && !within(w.hero, plan, 0.4);
    if (may && bank.amber === null && bank.wait === 0) bank.amber = hang(w, "wheel", plan.wheel, { r: 0.36 });
    if (!may && bank.amber !== null) {
      takeDown(w, bank.amber);
      bank.amber = null;
    }
    if (i === 1 && isDone(w, STACKS_BEAT.misfiled) && bank.gap !== plan.home && !bank.rolls && !within(w.hero, plan, 0.4)) roll(plan.home);
  });
  for (const foe of those(w, STACKS_BEAT.misfiled)) leads(w, foe, own, dt);
}
function moveStairs(w: World, own: Stacks, dt: number): void {
  own.stairs.forEach((stair, i) => {
    const plan = STAIRS[i]!;
    if (!stair.loose) {
      if (isShot(w, stair.amber)) {
        Object.assign(stair, { loose: true, amber: null });
        says(w, "brake breaks", plan.brake, 1.2);
        return;
      }
      const near = isOn(w, STACKS_BEAT.stairs) && (i === 0 || w.hero.y > 2.2);
      if (near && stair.amber === null) stair.amber = hang(w, "brake", plan.brake);
      return;
    }
    if (stair.at === plan.to) return;
    const was = stair.at;
    stair.at = Math.max(plan.to, stair.at - LADDERS.speed * dt);
    if (Math.floor(was * 1.5) !== Math.floor(stair.at * 1.5)) says(w, "stair rolls", { x: stair.at, y: plan.y, z: plan.z }, 0.7);
    if (stair.at === plan.to) says(w, "stair stands", { x: stair.at, y: plan.y, z: plan.z });
  });
  if (own.stairs.every(({ at }, i) => at === STAIRS[i]!.to)) w.flags.add("stairs rolled");
}
function step(w: World, own: Stacks, dt: number): void {
  // He comes back into the store, and must not find the archive open.
  if (w.part > PART.stacks) own.door = 0;
  else if (hasBegun(w, STACKS_BEAT.asks) && own.door < 1) {
    own.asked = (own.asked ?? 0) + dt;
    if (own.asked > 2.4) {
      if (own.door === 0) says(w, "shelf slides", { x: 9.2, z: 94.4 }, 1.2);
      own.door = Math.min(1, own.door + dt / 1.8);
      if (own.door === 1) says(w, "shelf stands", { x: 9.2, z: 94.4 });
    }
  }
  if (w.part >= PART.stacks - 1 && w.part <= PART.stacks) {
    // The ladder hall lies right behind this wall: no metre of it counts before he is through the door.
    if (w.hero.x < ARCHIVE.x1 && w.hero.z < 102) w.s = Math.min(w.s, s(39.4, 97.2) - 13.5);
    moveBanks(w, own, dt);
    moveStairs(w, own, dt);
  }
  placeAll(w, own);
}

/** Goes to the gap that is open, instead of to the one where the way was drawn. */
function pilot(w: World, own: Stacks, orders: Orders): Orders | null {
  const { hero } = w;
  if (w.part !== PART.stacks || hero.x > 39 || hero.x < 14 || orders.dodge || w.foes.some((foe) => sees(w, hero, foe)) || !isCalm(w, 3)) return null;
  const i = BANKS.findIndex(({ x1 }) => hero.x < x1 + 0.4);
  const bank = own.banks[i];
  if (!bank || (i === 1 && !isDone(w, STACKS_BEAT.misfiled) && bank.gap !== null)) return null;
  const { x0, x1 } = BANKS[i]!;
  if (bank.gap === null || bank.rolls) return hero.x > x0 - 1.4 ? goingTo(w, orders, { x: x0 - 1.8, z: hero.z }) : null;
  const z = gapAt(bank.gap);
  if (Math.abs(hero.z - z) > 0.7 && hero.x < x0 + 0.3) return goingTo(w, orders, { x: x0 - 1.2, z });
  return flatGap(hero, { x: x1 + 1.2, z }) > 0.3 ? goingTo(w, orders, { x: x1 + 1.2, z }) : null;
}

export const stacks: Section<Stacks> = { floors, walls, movers: still(["archive door", ...stackNames, ...stairNames]), gifts, beats, create, step, pilot };
