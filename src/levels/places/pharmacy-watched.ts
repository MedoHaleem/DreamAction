import { type Beat, flatGap, type Floor, type Gift, headingTo, layZone, type Orders, passes, smooth, turnTo, type Wall, type World } from "../world";
import { carried, comes, DOOR, floor, goingTo, hang, hasBegun, isCalm, isDone, isOn, isShot, looking, room, says, type Section, set, still, takeDown, wall } from "./pharmacy-common";
import { metres, PART } from "./pharmacy-way";

/** The watched shelves: they have learnt it from the Queuers, and move only while he does not look. Then a duct of ice down to the cold room, and the bell on the counter that he has to ring himself. */

export const WATCHED_BEAT = { unseen: "only when unseen", between: "between two looks", drops: "the warm drops end", name: "name, please" } as const;
export const WATCHED = { x0: -36, x1: -17, z0: 140, z1: 159, high: 4.4, first: [147.2, 148], second: [-27.4, -26.6] } as const;
/** The two shelves in the way: the middle of each as it is shut, how far it moves, and whether it lies along x. */
export const WATCHERS = [
  { name: "watched 1", x: -29.55, z: 147.6, hw: 1.75, hd: 0.36, dx: 3.5, dz: 0 }, { name: "watched 2", x: -27, z: 154, hw: 0.36, hd: 1.7, dx: 0, dz: -3.4 },
] as const;
/** He looks at one inside of this angle from his crosshair, and nearer than `far`. It holds for whoever stands in it. */
export const LOOKS = { off: (50 * Math.PI) / 180, far: 11, opens: 0.8, shuts: 0.35, holds: 1.35 } as const;
/**
 * What staring costs: whoever keeps the shelf that is in his way before his crosshair, inside of `off` and nearer than `far`, has
 * `warns` seconds until its eyes glow and it rattles, and `throws` until it throws its goods where he stands then. Looking
 * away eases it, and with somebody at his throat it is half as strict.
 */
export const STARE = { off: (28 * Math.PI) / 180, far: 8, warns: 1.5, throws: 3, again: 1.5, eases: 2.5, r: 1.15, falls: 0.95, costs: 10 } as const;
export const DUCT = { y: -1, x0: -13.8, x1: -10.4, z0: 143.8, z1: 158.6, to: -4.9 } as const;
export const BELL = { x: 0, y: 1.5, z: 178.8, reach: 1.2, from: 170.4 } as const;

export interface Watched {
  /** How far each is open, 0..1, and whether it moves just now. */
  open: number[];
  moves: boolean[];
  bell: number | null;
  /** The first is shut for good. */
  shut: boolean;
  /** For how many seconds each has been stared at. */
  stare: number[];
}

const [first0, first1] = WATCHED.first;
const [second0, second1] = WATCHED.second;
const floors: readonly Floor[] = [
  floor(WATCHED.x0, WATCHED.x1, WATCHED.z0, WATCHED.z1), { shape: "box", x: -15.4, z: 157, hw: 1.6, hd: 1.65, turn: Math.PI / 2, y: 0, rise: DUCT.y },
  floor(DUCT.x0, DUCT.x1, DUCT.z0, DUCT.z1, { y: DUCT.y }), floor(DUCT.x1 - 0.1, DUCT.to + 0.1, DUCT.z0, 147, { y: DUCT.y }),
];
const walls: readonly Wall[] = [
  ...room([WATCHED.x0, WATCHED.x1, WATCHED.z0, WATCHED.z1], { x0: [[141, 144]], x1: [[155.4, 158.6]] }),
  wall(WATCHED.x0, -31.3, first0, first1, WATCHED.high), wall(-27.8, WATCHED.x1, first0, first1, WATCHED.high),
  wall(second0, second1, first1, 152.3, WATCHED.high), wall(second0, second1, 155.7, WATCHED.z1, WATCHED.high),
  ...WATCHERS.map(({ name, hw, hd }) => carried(name, hw, hd, WATCHED.high)),
  // A low trolley in each cell, to go round.
  wall(-33.4, -31.8, 152.6, 153.6, 1.1), wall(-22.6, -21, 151.2, 152.4, 1.1), wall(-22, -20.6, 143, 144.4, 1.1),
  wall(WATCHED.x1, WATCHED.x1 + 0.3, 155.4, 158.6, DOOR, { id: "shelves door" }),
  ...room([-16.7, DUCT.x0 - 0.3, 155.4, 158.6], { x0: [[155.4, 158.6]], x1: [[155.4, 158.6]] }, { y: -1, high: 4.4, door: 4.3 }),
  ...room([DUCT.x0, DUCT.x1, DUCT.z0, DUCT.z1], { x0: [[155.4, 158.6]], x1: [[DUCT.z0, 147]] }, { y: DUCT.y, high: 4, door: 3.4 }),
  ...room([DUCT.x1 + 0.3, DUCT.to - 0.3, DUCT.z0, 147], { x0: [[DUCT.z0, 147]], x1: [[DUCT.z0, 147]] }, { y: DUCT.y, high: 4 }),
];
const gifts: readonly Gift[] = [{ what: "heart", x: -18.4, y: 0, z: 153.6 }, { what: "star", x: 0, y: 0, z: 138.2 }];

const s = (x: number, z: number, y = 0): number => metres("collects", x, z, y);
const beats: readonly Beat[] = [
  { id: WATCHED_BEAT.unseen, part: PART.watched, at: s(-34.8, 142.7), idea: "Now the shelves have learnt it from the Queuers. The way on is shut while he looks at it, and opens as soon as he turns away. He walks through backwards, or by looking at something else.", says: "Don't stare—the shelves only slide open when you look away.", until: { reach: s(-29.6, 149.2) } },
  {
    id: WATCHED_BEAT.between, part: PART.watched, at: s(-29.6, 149.4), after: WATCHED_BEAT.unseen, idea: "The same shelves with somebody between them. To hold the Queuers he has to look at them; to have a way round he has to look away.", says: "Look to freeze the Queuers—look away to open your path.", most: 6, then: { removes: ["shelves door"] },
    comes: [comes("queuer", -34.6, 157.4), comes("queuer", -29.4, 157.8, { after: 1.5 }), comes("warder", -35, 149.4, { after: 2.5 }), comes("queuer", -22.4, 156.6, { after: 4 })],
  },
  { id: WATCHED_BEAT.drops, part: PART.cold, at: s(-12, 153.6, -1), idea: "A duct of ice, breath in the air. The pipe he followed is frozen here; on the wall the numbers of all who were asked to wait, scratched one below the other. The last is his.", says: "Scratched into the ice—the last waiting number is yours.", until: { reach: s(-5.6, 145.4, -1) } },
  { id: WATCHED_BEAT.name, part: PART.round, at: metres("back", 0, 166.4), idea: "The passage to the round counter: hundreds of slips with names, all struck out. The green cross stands straight above him and has stopped blinking. Nobody comes before he rings the bell on the counter himself.", says: "Ring the counter bell for service.", until: { flag: "rang" } },
];

const create = (w: World): Watched => {
  place(w, [0, 0]);
  return { open: [0, 0], moves: [false, false], bell: null, shut: false, stare: [0, 0] };
};
const place = (w: World, open: readonly number[]): void => WATCHERS.forEach(({ name, x, z, dx, dz }, i) => {
  const k = smooth(0, 1, open[i]!);
  set(w, name, x + dx * k, 0, z + dz * k);
});
/** Whether he looks at it. */
export function isLookedAt(w: World, i: number): boolean {
  const { hero } = w;
  const at = WATCHERS[i]!;
  return flatGap(at, hero) > LOOKS.far || Math.abs(turnTo(hero.yaw, headingTo(hero, at))) < LOOKS.off;
}
/** Whether a shelf is the one in his way, and he stands before it and stares. */
function isStaredAt(w: World, own: Watched, i: number): boolean {
  const { hero } = w;
  const at = WATCHERS[i]!;
  const before = i === 0 ? !own.shut && hero.z < first0 : hero.z > first1 && hero.x < second0;
  return before && own.open[i]! < 0.5 && flatGap(at, hero) < STARE.far && Math.abs(turnTo(hero.yaw, headingTo(hero, at))) < STARE.off;
}
function stares(w: World, own: Watched, dt: number): void {
  const pace = isCalm(w) ? dt : dt / 2;
  own.stare = own.stare.map((was, i) => {
    const at = WATCHERS[i]!;
    if (!isStaredAt(w, own, i)) return Math.max(0, was - dt * STARE.eases);
    if (passes(was, pace, STARE.warns)) says(w, "shelf stares", { ...at, y: 2.2 });
    if (was + pace < STARE.throws) return was + pace;
    const { x, y, z } = w.hero;
    layZone(w, null, { x, y, z }, { kind: "goods", r: STARE.r, warn: STARE.falls, lasts: 0.12, damage: STARE.costs });
    says(w, "shelf throws", { ...at, y: 3.6 });
    return STARE.throws - STARE.again;
  });
  for (const { kind, t, warn, x, y, z } of w.zones) if (kind === "goods" && t >= warn && t - dt < warn) says(w, "goods land", { x, y, z });
}
function step(w: World, own: Watched, dt: number): void {
  const { hero } = w;
  if (w.part === PART.watched) {
    // The first one has done its part once he is well past it, and does not open again behind him.
    if (hasBegun(w, WATCHED_BEAT.between) && hero.z > first1 + 0.8) own.shut = true;
    own.open = own.open.map((was, i) => {
      const at = WATCHERS[i]!;
      const holds = Math.abs(hero.x - at.x) < at.hw + LOOKS.holds && Math.abs(hero.z - at.z) < at.hd + LOOKS.holds && was > 0.6;
      const now = (i === 0 && own.shut) || (isLookedAt(w, i) && !holds) ? Math.max(0, was - dt / LOOKS.shuts) : Math.min(1, was + dt / LOOKS.opens);
      const moves = now !== was;
      if (moves && !own.moves[i]) says(w, now > was ? "shelf slides" : "shelf slams", at, now > was ? 0.8 : 1);
      own.moves[i] = moves;
      return now;
    });
    place(w, own.open);
    stares(w, own, dt);
    // Whoever is in the second cell has come through its shelf, however near the way before it runs behind the wall.
    if (hero.x > second1 && hero.z > first1) w.s = Math.max(w.s, s(-24.6, 154));
  }
  if (w.part !== PART.round || w.flags.has("rang")) return;
  if (own.bell === null) {
    if (isOn(w, WATCHED_BEAT.name) && hero.z > BELL.from) own.bell = hang(w, "bell", BELL, { health: 4, r: 0.26 });
    return;
  }
  if (!isShot(w, own.bell) && flatGap(BELL, hero) > BELL.reach) return;
  takeDown(w, own.bell);
  own.bell = null;
  w.flags.add("rang");
  says(w, "counter bell", BELL, 1.5);
}

/** Backwards through whatever does not want to be looked at. */
function pilot(w: World, own: Watched, orders: Orders): Orders | null {
  const { hero } = w;
  if (w.part !== PART.watched || !isCalm(w, 12)) return null;
  if (hero.x > second1 && hero.z > first1 && hero.z < 152.6) return goingTo(w, orders, { x: -24.4, z: 154 });
  const i = !own.shut && hero.z < WATCHERS[0].z + 0.9 ? 0 : (hero.x < WATCHERS[1].x || (hero.x < WATCHERS[1].x + 0.9 && hero.z > 152.4)) && isDone(w, WATCHED_BEAT.unseen) ? 1 : null;
  if (i === null || (i === 1 && w.beats[WATCHED_BEAT.between]!.queue.length > 1)) return null;
  const at = WATCHERS[i];
  const [before, after] = i === 0 ? [{ x: at.x, z: at.z - 1.6 }, { x: at.x, z: at.z + 1.6 }] : [{ x: at.x - 1.6, z: at.z }, { x: at.x + 1.6, z: at.z }];
  const way = i === 0 ? 0 : Math.PI / 2;
  if (flatGap(at, hero) > 5) return goingTo(w, orders, before);
  const seen = looking(w, orders, way + Math.PI);
  const aside = i === 0 ? Math.abs(hero.x - at.x) : Math.abs(hero.z - at.z);
  return goingTo(w, seen, own.open[i]! > 0.9 && aside < 0.6 ? after : before);
}
export const watched: Section<Watched> = { floors, walls, movers: still(WATCHERS.map(({ name }) => name)), gifts, beats, create, step, pilot };
