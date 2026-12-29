import { fell } from "../blows";
import { type Beat, clamp, FETCHES, type Floor, flatGap, type Gift, headingTo, hurt, isLeftBy, type Leap, type Orders, passes, smooth, turnTo, type Wall, type World } from "../world";
import { comes, floor, goingTo, isCalm, isDone, isOn, says, type Section, set, standing, still, those, wall } from "./pharmacy-common";
import { SCALES_BEAT } from "./pharmacy-scales";
import { metres, PART, STRETCHES } from "./pharmacy-way";

/**
 * The waiting hall a second time: everybody in it has turned round and looks at him, and whenever he looks away the crowd
 * takes a step. A tall shelf falls against the stump of a ramp at the gallery and becomes the way up; from there the way goes over the shelves that he has walked between, and
 * down with the last pair of them to the grille, for which he now has the paper.
 */

export const TOPS_BEAT = { turned: "the queue has turned", heads: "heads below", top: "top shelf", breathe: "the shelves breathe", sinks: "the last one sinks" } as const;

/** Those who stand in the hall now. Each takes at most so many steps towards him, and never onto the way. */
export const CROWD: readonly { x: number; z: number }[] = [
  [4.4, 41], [6.2, 30.6], [4.6, 28.4], [7, 26.2], [4.9, 24], [6.6, 21.4], [4.3, 19.2], [6.1, 16.6], [3.4, 12.2], [-2.9, 40.2], [-2.7, 31.6], [-3, 28.2], [-2.8, 22.4], [-3, 18.4], [-2.6, 15.4], [6.7, 12.4],
].map(([x, z]) => ({ x: x!, z: z! }));
export const STEPS = { every: 1.3, long: 0.6, most: 4, clear: 1.5, off: (48 * Math.PI) / 180, lasts: 0.22 } as const;
export const crowdNames = CROWD.map((_, i) => `turned ${i + 1}`);
/** Which of them are no patients. The rest never do more than step. */
const ALIVE: readonly number[] = [4, 12, 6, 0];

/** The slope up to the gallery along the wall: the back of the shelf below, and above it what is left of a loading ramp. */
export const RAMP = { x0: -9.1, x1: -6.1, z0: 13.5, z1: 27.5, y: 5.5 } as const;
/** The tall shelf at the foot of it. It creaks and leans for `warns` seconds, falls for `falls`, and only then is it a way. */
export const SHELF = { long: 7.7, deep: 0.6, warns: 1.8, falls: 0.9 } as const;
const LIES = SHELF.warns + SHELF.falls;
export const GALLERY = { y: 5.5, z1: 43.4, cross: 40.4 } as const;
export const BOARDS = { y: 5.5, west: [-4.9, -2], east: [2, 4.9], z0: 43.4, west1: 57, east0: 53.4, z1: 65, cross: 62 } as const;
/** The pairs of the narrow aisle from above: each stands together for a while, then rattles, parts, and closes again. `open` is how far apart, of all it can. */
export const TOPS = { y: 5, z0: 65, long: 4.6, pairs: 6, hw: 1.5, beam: 0.42, period: 6.4, together: 3.6, rattles: 0.8, parts: 0.35, apart: 1.3, shifts: 1.5, open: 0.55, costs: 10 } as const;
export const LIFT = { waits: 1.1, seconds: 4, deep: 5 } as const;
export const GRILLE = { z: 96, high: 4.2 } as const;

interface Figure {
  /** How many steps it has taken; `GONE` for whoever was no patient. */
  steps: number;
  from: { x: number; z: number };
  at: { x: number; z: number };
  to: { x: number; z: number };
  t: number;
  heading: number;
}
export const GONE = 99;
export interface Tops {
  crowd: Figure[];
  /** Seconds for which he has looked away. */
  away: number;
  /** Seconds since the tall shelf began to lean, or null while it stands. */
  ramp: number | null;
  clock: number;
  /** How far apart each pair is while he walks above them, as a share of all it can. */
  pairs: number[];
  /** Seconds of the lift, 0 while it is up. */
  lift: number;
  /** The last beam he stood on. */
  safe: number;
}

export const beamAt = (i: number): number => TOPS.z0 + TOPS.long * i;
const shelfNames = (i: number): string[] => [`shelf left ${i + 1}`, `shelf right ${i + 1}`];
const floors: readonly Floor[] = [
  floor(RAMP.x0, RAMP.x1, RAMP.z0, RAMP.z1, { id: "ramp", y: 0, rise: RAMP.y }),
  floor(RAMP.x0, RAMP.x1, RAMP.z1, GALLERY.z1, { y: GALLERY.y }), floor(RAMP.x1 - 0.1, -2.2, GALLERY.cross, GALLERY.z1 + 0.1, { y: GALLERY.y }),
  floor(BOARDS.west[0], BOARDS.west[1], BOARDS.z0, BOARDS.west1, { y: BOARDS.y }), floor(BOARDS.east[0], BOARDS.east[1], BOARDS.east0, BOARDS.z1, { y: BOARDS.y }),
  floor(-2.2, 2.1, BOARDS.cross, BOARDS.z1 - 0.2, { y: BOARDS.y }),
  // Beams between the pairs, which stay where they are.
  ...Array.from({ length: TOPS.pairs }, (_, i) => floor(-3, 3, beamAt(i) - (i === 0 ? 0.4 : TOPS.beam), beamAt(i) + TOPS.beam, { y: TOPS.y })),
  ...Array.from({ length: TOPS.pairs }, (_, i) => shelfNames(i).map((mover): Floor => ({ shape: "box", mover, x: 0, z: 0, hw: TOPS.hw + 0.02, hd: TOPS.long / 2, y: TOPS.y }))).flat(),
];
const rail = (x0: number, x1: number, z0: number, z1: number, y: number): Wall => wall(x0, x1, z0, z1, y + 1, { low: y, see: true });
/** Cartons on the boards: something to stand behind. */
export const CARTONS = [[-4.9, -4.1, 47.4, 48.6], [-2.9, -2.1, 50.6, 51.6], [4.2, 4.9, 58.4, 60.2]] as const;
const walls: readonly Wall[] = [
  ...crowdNames.map((mover): Wall => ({ shape: "post", id: "crowd", mover, x: 0, z: 0, r: 0.3, low: 0, high: 1.8, see: true })),
  wall(RAMP.x0, RAMP.x1, RAMP.z0, RAMP.z0 + SHELF.deep, SHELF.long, { id: "tall shelf" }),
  // Under the shelf, once it lies.
  ...[1, 2, 3, 4, 5].map((i) => wall(RAMP.x0, RAMP.x1, RAMP.z0 + (14 * i) / 6, RAMP.z0 + (14 * (i + 1)) / 6, (RAMP.y * i) / 6 - 0.06, { id: "ramp" })),
  rail(RAMP.x1 - 0.06, RAMP.x1, RAMP.z1, GALLERY.cross, GALLERY.y), rail(RAMP.x1, -2.2, GALLERY.cross - 0.06, GALLERY.cross, GALLERY.y),
  rail(BOARDS.west[1] - 0.04, BOARDS.west[1], BOARDS.z0, 53.8, BOARDS.y), rail(BOARDS.east[0], BOARDS.east[0] + 0.04, 57, BOARDS.cross, BOARDS.y),
  ...CARTONS.map(([a, b, c, d]) => wall(a, b, c, d, BOARDS.y + 1.1, { low: BOARDS.y })),
  wall(-9.1, 9.1, GRILLE.z - 0.06, GRILLE.z + 0.06, GRILLE.high, { id: "grille", see: true }),
];
const leaps: readonly Leap[] = [{ from: { x: -2.25, y: BOARDS.y, z: 55.4 }, to: { x: 2.35, y: BOARDS.y, z: 55.4 }, wide: 1.5 }];
const gifts: readonly Gift[] = [{ what: "heart", x: -7.6, y: GALLERY.y, z: 36.8 }, { what: "star", x: 4.3, y: BOARDS.y, z: 63.9 }, { what: "star", x: -2.6, y: 0, z: 94.4 }];

const s = (x: number, z: number, y = 0): number => metres("tops", x, z, y);
const from = (i: number): { x: number; z: number } => CROWD[ALIVE[i]!]!;
const beats: readonly Beat[] = [
  {
    id: TOPS_BEAT.turned, part: PART.windows, at: s(8.8, 36), after: SCALES_BEAT.windows, idea: "The waiting hall again, by night light. Every figure has turned round and faces him, and whenever he looks away the whole crowd takes a step towards him; four of them are no patients.",
    says: "Every figure has turned—and they creep closer when you look away.", most: 6,
    comes: [comes("queuer", from(0).x, from(0).z, { after: 0.8 }), comes("queuer", from(1).x, from(1).z, { after: 1.8 }), comes("confessor", 6.4, 41.2, { after: 3.5 }), comes("queuer", from(2).x, from(2).z, { after: 4.5 }), comes("queuer", from(3).x, from(3).z, { after: 6 }), comes("clacker", -7.6, 41.6, { after: 8 })],
  },
  { id: TOPS_BEAT.heads, part: PART.windows, at: s(-7.6, 14.4, 0.4), after: TOPS_BEAT.turned, idea: "The tall shelf at the end of the hall creaks, leans and falls against the gallery. Up its back and along the wall, over the hall. Nobody follows. All heads do, one row after the other, as he walks above them.", says: "Climb the fallen shelf—their eyes follow every step above.", until: { flag: "on the gallery" } },
  {
    id: TOPS_BEAT.top, part: PART.tops, at: s(-3.7, 45.6, 5.5), idea: "On top of the long aisle, on boards and cartons. What ran under the shelves comes over their edge now, an Eyewall hangs flat above the gap, and in the middle he has to leap across the aisle.",
    says: "Watch the shelf edge and the gap—leap across to the far aisle!", most: 6, comes: [comes("blister", 3.5, 57.6, { y: 5.5 }), comes("eyewall", 0, 61, { y: 6, after: 0.6 }), comes("blister", 3.4, 62.8, { y: 5.5, after: 2.5 }), comes("eyewall", 0, 48, { y: 6, after: 4 }), comes("phoropter", 0, 63.6, { y: 5.5, after: 7 })],
  },
  { id: TOPS_BEAT.breathe, part: PART.tops, at: s(0, 63.4, 5.3), after: TOPS_BEAT.top, idea: "He walks on the shelves of the narrow aisle. Pair after pair rattles, parts under his feet and closes again: go when they come together, and stand on the beams between.", says: "Cross when the shelves close—rest on the fixed beams between!", until: { reach: s(0, 88.8, 5) } },
  { id: TOPS_BEAT.sinks, part: PART.tops, after: TOPS_BEAT.breathe, idea: "The last pair goes down with him like a lift, and he stands before the grille again. It takes the paper and goes up.", says: "Stamped and received. Ride the last shelf down to the grille.", until: { flag: "grille up" }, then: { removes: ["grille"] } },
];

/** Metres from a place to the way through the hall. */
const wayFrom = (x: number, z: number): number => {
  const list = STRETCHES.tops.slice(1, 8);
  return Math.min(...list.slice(1).map((b, i) => {
    const a = list[i]!;
    const long = Math.hypot(b.x - a.x, b.z - a.z);
    const k = clamp(((x - a.x) * (b.x - a.x) + (z - a.z) * (b.z - a.z)) / (long * long || 1), 0, 1);
    return Math.hypot(x - a.x - (b.x - a.x) * k, z - a.z - (b.z - a.z) * k);
  }));
};
const placeCrowd = (w: World, own: Tops): void => own.crowd.forEach(({ at, heading }, i) => set(w, crowdNames[i]!, at.x, 0, at.z, heading));
function create(w: World): Tops {
  const past = (beat: string): boolean => isDone(w, beat);
  if (!past(TOPS_BEAT.turned)) w.off.add("ramp");
  // It has only been put there when he comes back.
  w.off.add("tall shelf");
  if (!past(SCALES_BEAT.dispenser) || past(TOPS_BEAT.breathe)) w.off.add("crowd");
  const own: Tops = {
    crowd: CROWD.map((at) => ({ steps: 0, from: at, at, to: at, t: 9, heading: 0 })), away: 0, ramp: past(TOPS_BEAT.turned) ? 9 : null, clock: 0,
    pairs: Array.from({ length: TOPS.pairs }, () => 0), lift: past(TOPS_BEAT.sinks) ? 99 : 0, safe: 0,
  };
  if (past(TOPS_BEAT.turned)) for (const i of ALIVE) own.crowd[i]!.steps = GONE;
  placeCrowd(w, own);
  return own;
}

const hasLeft = (w: World, i: number): boolean => w.foes.some(({ who, home }) => who === "queuer" && flatGap(home, CROWD[i]!) < 0.1);
function moveCrowd(w: World, own: Tops, dt: number): void {
  if (w.part !== PART.windows && w.part !== PART.tops) return;
  w.off.delete("crowd");
  const { hero } = w;
  const looks = w.flags.has("they look") || w.part === PART.tops;
  const awake = isOn(w, TOPS_BEAT.turned);
  let steps = false;
  for (const [i, one] of own.crowd.entries()) {
    if (awake && hasLeft(w, i)) one.steps = GONE;
    if (one.steps === GONE) {
      one.at = one.to = one.from = { x: 60 + i, z: -60 };
      continue;
    }
    const goal = looks ? headingTo(one.at, hero) : 0;
    one.heading += turnTo(one.heading, goal) * Math.min(1, dt * (looks ? 5 : 1));
    if (one.t < STEPS.lasts) {
      one.t += dt;
      const k = smooth(0, STEPS.lasts, one.t);
      one.at = { x: one.from.x + (one.to.x - one.from.x) * k, z: one.from.z + (one.to.z - one.from.z) * k };
      continue;
    }
    if (!awake || own.away < STEPS.every || one.steps >= STEPS.most || ALIVE.includes(i)) continue;
    const way = headingTo(one.at, hero);
    const to = { x: one.at.x + Math.sin(way) * STEPS.long, z: one.at.z + Math.cos(way) * STEPS.long };
    // Not onto the way, not into each other, not before his nose, and not into the chairs.
    const free = wayFrom(to.x, to.z) > STEPS.clear && flatGap(to, hero) > 2 && own.crowd.every((other) => other === one || flatGap(other.to, to) > 0.9) && to.x < 6.9 && to.x > -3.4;
    if (!free) continue;
    Object.assign(one, { from: one.at, to, t: 0, steps: one.steps + 1 });
    steps = true;
  }
  const middle = { x: 3, z: hero.z > 26 ? 18 : 36 };
  own.away = steps ? 0 : awake && Math.abs(turnTo(hero.yaw, headingTo(hero, middle))) > STEPS.off ? own.away + dt : Math.min(own.away, STEPS.every * 0.5);
  if (steps) says(w, "crowd steps", middle, 1.2);
  placeCrowd(w, own);
}

/** Seconds in its turn of a pair, seen from above: the pairs follow each other as a breath goes along a row. */
const turnAt = (own: Tops, i: number, ahead = 0): number => (((own.clock + ahead - i * TOPS.shifts) % TOPS.period) + TOPS.period) % TOPS.period;
const openAt = (t: number): number => {
  const { together, rattles, parts, apart } = TOPS;
  const at = together + rattles;
  return smooth(at, at + parts, t) * (1 - smooth(at + parts + apart, at + parts * 2 + apart, t));
};
/** Whether a pair still stands together so many seconds from now. */
const holds = (own: Tops, i: number, ahead: number): boolean => i === TOPS.pairs - 1 || openAt(turnAt(own, i, ahead)) < 0.02;
function moveTops(w: World, own: Tops, dt: number): void {
  if (w.part !== PART.tops) return;
  const { hero } = w;
  own.clock += dt;
  const on = !isDone(w, TOPS_BEAT.breathe);
  own.pairs = own.pairs.map((_, i) => {
    if (!on || i === TOPS.pairs - 1) return 0;
    // Nobody goes that way before those on the boards have fallen.
    if (!isDone(w, TOPS_BEAT.top)) return i === 0 ? TOPS.open : 0;
    const [before, t] = [turnAt(own, i, -dt), turnAt(own, i)];
    const at = { x: 0, y: TOPS.y, z: beamAt(i) + TOPS.long / 2 };
    if (Math.abs(at.z - hero.z) < 14) {
      if (passes(before, dt, TOPS.together)) says(w, "shelf rattles", at, 1.1);
      if (passes(before, dt, TOPS.together + TOPS.rattles)) says(w, "shelf slides", at);
      if (passes(before, dt, TOPS.together + TOPS.rattles + TOPS.parts * 2 + TOPS.apart - 0.05)) says(w, "shelf slams", at, 0.7);
    }
    return TOPS.open * openAt(t);
  });
  if (hero.on && hero.y > TOPS.y - 0.3) own.safe = clamp(Math.floor((hero.z - TOPS.z0 + 0.6) / TOPS.long), 0, TOPS.pairs - 1);
  // Whoever falls between them stands on the last beam again.
  if (hero.z < TOPS.z0 - 0.6 || hero.y > TOPS.y - 2.2 || own.lift > 0) return;
  const back = { x: 0, y: TOPS.y, z: beamAt(own.safe) };
  Object.assign(hero, { ...back, was: { ...back }, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, dodging: null, diving: null, leap: null, aired: 0, fellFrom: TOPS.y, safe: 0 });
  hurt(w, TOPS.costs, { x: hero.x, z: hero.z - 1 });
  hero.safe = 1;
  w.events.push({ kind: "fell" });
}
/** How far down the last pair is. */
export const deepOf = ({ lift }: Tops): number => LIFT.deep * smooth(LIFT.waits, LIFT.waits + LIFT.seconds, lift);
function moveLift(w: World, own: Tops, dt: number): void {
  if (!isOn(w, TOPS_BEAT.sinks)) return;
  const { hero } = w;
  const was = own.lift;
  const last = beamAt(TOPS.pairs - 1);
  if (was === 0 && !(hero.z > last + 1 && hero.on)) return;
  const at = { x: 0, y: TOPS.y, z: last + 2.3 };
  if (was > 0 && was < LIFT.waits + LIFT.seconds && isLeftBy(w, ["shelf left 6", "shelf right 6"], at, { ...at, y: TOPS.y - LIFT.deep })) {
    // He has stepped back to the beam, as its rattling has taught him: it comes up again, and waits.
    own.lift = Math.max(0, was - dt * FETCHES);
    return;
  }
  own.lift += dt;
  if (was === 0) says(w, "shelf rattles", { x: 0, y: TOPS.y, z: last + 2.3 });
  if (passes(was, dt, LIFT.waits)) says(w, "pair sinks", { x: 0, y: TOPS.y, z: last + 2.3 }, 1.2);
  if (passes(was, dt, LIFT.waits + LIFT.seconds)) says(w, "shelf stands", { x: 0, y: 0, z: last + 2.3 });
  if (own.lift < LIFT.waits + LIFT.seconds || w.flags.has("grille up") || hero.z < GRILLE.z - 3.4 || hero.y > 1) return;
  // The slot in the grille takes the paper as he stands before it.
  w.flags.add("grille up");
  says(w, "grille takes", { x: 0, y: 1.2, z: GRILLE.z }, 1.2);
  says(w, "grille rises", { x: 0, y: 2, z: GRILLE.z }, 1.3);
}
/** Metres along the way of the foot of the slope. */
const FOOT = s(-7.6, 13.2);
/** Whoever misses a board up there is gone. */
function drops(w: World): void {
  for (const foe of [...those(w, TOPS_BEAT.top)]) if (foe.who === "blister" && foe.y < 2) fell(w, foe, true, "shot");
}
/** The tall shelf: it says for a while that it will fall, and harms nobody. */
function topples(w: World, own: Tops, dt: number): void {
  const { hero } = w;
  if (own.ramp === null) {
    if (w.part === PART.windows) w.off.delete("tall shelf");
    if (!isDone(w, TOPS_BEAT.turned)) return;
    own.ramp = 0;
    says(w, "tall shelf leans", { x: -7.6, y: 5, z: 14 }, 1.5);
    return;
  }
  if (own.ramp >= 9) return;
  const was = own.ramp;
  own.ramp += dt;
  if (passes(was, dt, SHELF.warns * 0.55)) says(w, "goods spill", { x: -7.6, y: 0.2, z: 16 }, 1.3);
  if (passes(was, dt, SHELF.warns)) says(w, "tall shelf tips", { x: -7.6, y: 5, z: 15 }, 1.5);
  if (!passes(was, dt, LIES)) return;
  w.off.add("tall shelf");
  w.off.delete("ramp");
  // Whoever still stands where it comes down is pushed aside by it.
  if (hero.y < 1 && hero.x < RAMP.x1 + 0.4 && hero.z > RAMP.z0 + 0.2 && hero.z < RAMP.z1 + 0.4) Object.assign(hero, { x: RAMP.x1 + 0.38, vx: 0, vz: 0 });
  says(w, "tall shelf lies", { x: -7.6, y: 1.6, z: 18 }, 1.6);
}
function step(w: World, own: Tops, dt: number): void {
  if (isOn(w, TOPS_BEAT.turned)) {
    const state = w.beats[TOPS_BEAT.turned]!;
    // Nobody rises right beside him: then it is another one who turns out to be no patient.
    state.queue = state.queue.map((one) => {
      if (one.who !== "queuer" || flatGap(one, w.hero) > 4.8) return one;
      const taken = (at: { x: number; z: number }): boolean => state.queue.some((other) => flatGap(other, at) < 0.1) || w.foes.some((foe) => flatGap(foe.home, at) < 0.1);
      const free = own.crowd.findIndex((other, i) => other.steps === 0 && flatGap(CROWD[i]!, w.hero) > 5.5 && !taken(CROWD[i]!));
      return free < 0 ? one : { ...one, ...CROWD[free]! };
    });
    for (const foe of those(w, TOPS_BEAT.turned)) if (foe.who === "queuer") foe.guard ??= 0.8;
    // The door that he came through falls to behind him: nobody goes back into the passage.
    if (w.hero.x < 8.6 && w.off.has("staff door") && !w.foes.some(({ x, z }) => Math.abs(x - 9.6) < 0.9 && z > 34 && z < 38)) {
      w.off.delete("staff door");
      says(w, "shelf slams", { x: 9.6, z: 36 });
    }
  }
  topples(w, own, dt);
  // The passage that he came through lies behind the wall of this hall, and must not have him back.
  if (w.part === PART.windows && w.beats[TOPS_BEAT.turned]!.begun !== null) w.s = Math.max(w.s, s(8.8, 36) + 13.5);
  if (w.part === PART.windows && own.ramp !== null && own.ramp >= LIES) {
    if (w.hero.y > GALLERY.y - 0.3) w.flags.add("on the gallery");
    // Whoever walks beside the slope has not come along it.
    else if (w.hero.y < 0.1 && w.hero.z > RAMP.z0) w.s = Math.min(w.s, FOOT);
  }
  drops(w);
  moveCrowd(w, own, dt);
  moveTops(w, own, dt);
  moveLift(w, own, dt);
}

/** From beam to beam, when the next pair has just come together. */
function pilot(w: World, own: Tops, orders: Orders): Orders | null {
  const { hero } = w;
  // Also when he has come down from the gallery again, after somebody who fell from it.
  if ((w.part === PART.windows || (w.part === PART.tops && hero.z < TOPS.z0)) && own.ramp !== null && hero.y < 0.2 && !orders.dodge && isCalm(w)) {
    // To the foot of the slope, out from between the chairs first.
    const beneath = hero.x < RAMP.x1 - 0.1;
    if (hero.z < RAMP.z0 + 0.6 && beneath) return goingTo(w, orders, { x: -7.6, z: hero.z + 2 });
    if (beneath) return goingTo(w, orders, { x: RAMP.x1 + 0.4, z: hero.z + 0.2 });
    if (hero.z < RAMP.z0 - 0.4) return goingTo(w, orders, { x: -7.6, z: 11.8 });
    if (hero.x < -5.2) return goingTo(w, orders, { x: RAMP.x1 + 0.4, z: hero.z - 2 });
    // Down the middle, round whoever of the crowd stands there.
    const blocked = (x: number): boolean => own.crowd.some(({ at }) => Math.abs(at.x - x) < 0.75 && at.z < hero.z + 0.3 && at.z > hero.z - 2.4);
    const lane = [0, 1, -1, 2, -2, 3].find((x) => !blocked(x)) ?? 0;
    return Math.abs(hero.x - lane) > 1.2 ? goingTo(w, orders, { x: lane, z: hero.z + (blocked(hero.x) ? 0.2 : -0.8) }) : goingTo(w, orders, { x: lane, z: hero.z - 2 });
  }
  if (w.part !== PART.tops || hero.y < 3 || orders.dodge || !isDone(w, TOPS_BEAT.top) || hero.z < TOPS.z0 - 1.6) return null;
  if (own.lift > 0) return own.lift < LIFT.waits + LIFT.seconds + 0.2 ? standing(orders) : null;
  const i = clamp(Math.floor((hero.z - TOPS.z0 + 0.3) / TOPS.long), 0, TOPS.pairs - 1);
  const beam = beamAt(i);
  const onBeam = Math.abs(hero.z - beam) < TOPS.beam + 0.25;
  const free = [0, 0.3, 0.6, 0.9, 1.2, 1.5].every((ahead) => holds(own, i, ahead));
  if (onBeam && !free) return Math.abs(hero.z - beam) > 0.15 || Math.abs(hero.x) > 0.5 ? goingTo(w, orders, { x: 0, z: beam }) : standing(orders);
  return isCalm(w) ? goingTo(w, orders, { x: 0, z: hero.z + 2 }) : null;
}

export const tops: Section<Tops> = { floors, walls, movers: still(crowdNames), leaps, gifts, beats, create, step, pilot };
