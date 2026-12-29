import { FETCHES, flatGap, headingTo, hurt, near, type Orders, passes, pathAt, type Spot } from "../world";
import { HELD, isDone, isOn, letIn, type Midnight, say, stepTarget, strikeFoes, type Target } from "./midnight-own";
import { P, S } from "./midnight-way";
import {
  BACKWARDS, BARREL, BELT, FOLDS, HALTS, HALTS_AT, KEY, PINS, pinsAt, POOLS, POT, POTS, SHOP, SLIDES, STAIR, TIN, TINS, TRAIN, TRAIN_RIDES, trainAt,
} from "./midnight-west-plan";

/** The rules of the second turn: he goes inside the toys and winds them up himself. Where they stand is in `midnight-west-plan.ts`. */

export interface WestOwn {
  /** Seconds for which he has stood on the train, and since it set off; null before. */
  boards: number;
  ride: number | null;
  /** Seconds for which the paint line has run, its pots, and which of them are broken. */
  line: number;
  pots: Target[];
  broken: boolean[];
  /** How fast everybody who stands on wet colour is still sliding, he under 0. */
  slides: Map<number, { x: number; z: number }>;
  /** How deep each tin has sunk. */
  sunk: number[];
  /** Seconds on the clock of the folding stair. */
  folds: number;
  /** Seconds that the great key is wound. */
  wound: number;
  /** Until when the Drum Major lies under his own horses, by the dream's clock. */
  downs: number;
}
export const westOwn = (part: number): WestOwn => ({
  boards: 0, ride: part > P.carousel ? 99 : null, line: 0, pots: POTS.map(() => null), broken: POTS.map(() => part > P.shop), slides: new Map(), sunk: TINS.map(() => 0),
  folds: FOLDS.warn + FOLDS.flat, wound: part > P.works ? KEY.winds : 0, downs: -9,
});

/** The second of its ride at which the train stands nearest to him, and nearest to where it is now. */
function standsBy(ride: number, him: Spot): number {
  const gap = (t: number): number => {
    const { x, y, z } = trainAt(t);
    return Math.hypot(x - him.x, y - him.y, z - him.z);
  };
  const [from, to] = [[0, 0], ...HALTS_AT.map((at) => [at, Math.min(at + TRAIN.dwell, TRAIN_RIDES)])].reduce((a, b) => (gap(b[0]!) < gap(a[0]!) ? b : a)) as [number, number];
  return Math.max(from, Math.min(to, ride));
}

function stepTrain(w: Midnight, dt: number): void {
  const { hero, movers, own: { west } } = w;
  if (west.ride === null) {
    west.boards = hero.on?.mover === "train" && isOn(w, "b-train") ? west.boards + dt : 0;
    if (west.boards < TRAIN.waits) return;
    west.ride = 0;
    say(w, "train-starts", movers.train!.now);
  }
  if (west.ride >= TRAIN_RIDES) return;
  // Whoever has stepped off at a halt is waited for, and there it stands as it should: halfway in, its sill would shut him out.
  const goal = hero.on !== null && hero.on.mover !== "train" ? standsBy(west.ride, hero) : Infinity;
  if (goal <= west.ride) {
    west.ride = Math.max(goal, west.ride - dt * FETCHES);
    const { x, y, z, turn } = trainAt(west.ride);
    return void Object.assign(movers.train!.now, { x, y, z, turn });
  }
  dt = Math.min(dt, goal - west.ride);
  HALTS_AT.forEach((at, i) => {
    // They stand like toys, until it is nearly there.
    if (passes(west.ride!, dt, at - 1.5) && i < HALTS.length) letIn(w, "b-train", i ? 1 : 2);
    if (!passes(west.ride!, dt, at)) return;
    say(w, "train-halts", movers.train!.now);
  });
  west.ride += dt;
  const { x, y, z, turn } = trainAt(west.ride);
  Object.assign(movers.train!.now, { x, y, z, turn });
}

/** Whether the brushes still have colour. */
export const paints = ({ broken }: WestOwn): boolean => !broken.every(Boolean);
/** Seconds of the line until the first doll has its face, and until the next one, if nobody stops it. */
export const FACES = { first: 1.6, next: 17 } as const;
function stepLine(w: Midnight, dt: number): void {
  const { west } = w.own;
  const on = isOn(w, "b-line");
  if (on && paints(west)) {
    for (const at of [FACES.first, FACES.next]) {
      if (!passes(west.line, dt, at)) continue;
      letIn(w, "b-line");
      say(w, "doll-wakes", { ...BELT.wakes, y: SHOP.y + 1 });
    }
    west.line += dt;
  }
  POTS.forEach((at, i) => {
    const { target, shot } = stepTarget(w, west.pots[i]!, on && !west.broken[i] && west.line > FACES.first, at, { kind: "pot", ...POT });
    west.pots[i] = target;
    if (!shot) return;
    west.broken[i] = true;
    say(w, "pot-breaks", at);
    if (paints(west)) return;
    // Whoever is still blank stays blank.
    const beat = w.beats["b-line"]!;
    beat.queue = beat.queue.filter(({ after }) => after !== HELD);
    say(w, "line-stops", at);
  });
}
/** Nobody can stop on wet colour: whoever comes on to it goes on as he came, and whom he meets he throws. */
function stepPools(w: Midnight, dt: number): void {
  const { hero, own: { west: { slides } } } = w;
  if (w.part !== P.shop || !isDone(w, "b-line")) return;
  const wet = (at: Spot): boolean => at.y < SHOP.y + 0.5 && POOLS.some((pool) => flatGap(pool, at) < pool.r);
  for (const [id, body] of [[0, hero] as const, ...w.foes.map((foe) => [foe.id, foe] as const)]) {
    if (!body.on || !wet(body) || (id === 0 && (hero.dodging !== null || hero.leap !== null))) {
      slides.delete(id);
      continue;
    }
    const slide = slides.get(id) ?? { x: body.vx, z: body.vz };
    [slide.x, slide.z] = [near(slide.x, body.vx, SLIDES.keeps, dt), near(slide.z, body.vz, SLIDES.keeps, dt)];
    slides.set(id, slide);
    [body.kx, body.kz] = [slide.x - body.vx, slide.z - body.vz];
    if (id === 0 || Math.hypot(slide.x, slide.z) < SLIDES.fast) continue;
    strikeFoes(w, (foe) => foe.id !== id && flatGap(foe, body) < SLIDES.reach + 0.5, SLIDES.points, { x: slide.x * 0.9, z: slide.z * 0.9 }, "slides-into");
  }
}

function stepTins(w: Midnight, dt: number): void {
  const { hero, movers, own: { west: { sunk } } } = w;
  TINS.forEach((at, i) => {
    const name = `tin-${i}`;
    const under = hero.on?.mover === name;
    if (!under && sunk[i] === 0) return;
    sunk[i] = Math.max(0, Math.min(TIN.most, sunk[i]! + (under ? TIN.sinks : -TIN.rises) * dt));
    movers[name]!.now.y = at.y - sunk[i]!;
  });
}

/** How the folding stair is just now: it rattles, lies flat, or can be climbed. */
export function stairAt(folds: number): "rattles" | "flat" | "steps" {
  const t = folds % FOLDS.every;
  return t < FOLDS.warn ? "rattles" : t < FOLDS.warn + FOLDS.flat ? "flat" : "steps";
}
function stepStair(w: Midnight, dt: number): void {
  const { hero, own: { west } } = w;
  if (!isOn(w, "b-folding-stair")) return;
  const was = stairAt(west.folds);
  west.folds += dt;
  const is = stairAt(west.folds);
  if (is !== was && is !== "steps") say(w, is === "flat" ? "stair-folds" : "stair-rattles", { ...STAIR, y: 5 });
  if (is !== "flat") return;
  if (hero.on?.tag === "stair") [hero.slowed, hero.kz] = [0.1, FOLDS.slides];
  for (const foe of w.foes) if (foe.on?.tag === "stair") foe.kz = FOLDS.slides + 3;
}

function stepPins(w: Midnight): void {
  const { hero } = w;
  if (!isOn(w, "b-barrel") || hero.on?.tag !== "barrel") return;
  for (const { x, gap } of pinsAt(w.dream)) {
    if (Math.abs(hero.x - x) > PINS.thick + 0.3 || Math.abs(hero.z - gap) < PINS.half - 0.15) continue;
    if (!hurt(w, PINS.damage, { x: x - 1, y: hero.y + 0.5, z: hero.z })) continue;
    [hero.kx, hero.kz] = [6, 0];
    say(w, "pin-strikes", hero);
  }
}

function stepKey(w: Midnight, dt: number): void {
  const { hero, own: { west } } = w;
  if (!isOn(w, "b-wind")) return;
  const on = hero.on?.tag === "key" && flatGap(hero, KEY) < KEY.plate;
  const was = west.wound;
  west.wound = Math.max(0, was + (on ? dt : -KEY.slips * dt));
  const turn = KEY.winds / 4;
  if (Math.floor(west.wound / turn) > Math.floor(was / turn)) say(w, "key-turned", { x: KEY.x, y: 9, z: KEY.z });
  if (west.wound >= KEY.winds) w.flags.add("wound");
}

/** The Drum Major feels little while he stands, and twice as much while his own horses have him down. */
export function rideDown(w: Midnight, met: Midnight["foes"]): void {
  const major = met.find(({ who, beat }) => who === "tin_hussar" && beat === "b-major");
  if (!major) return;
  w.own.west.downs = w.dream + BACKWARDS.downs;
  major.rests = Math.max(major.rests, BACKWARDS.downs);
  say(w, "major-falls", major);
}
function stepMajor(w: Midnight): void {
  if (!isOn(w, "b-major")) return;
  for (const foe of w.foes) if (foe.who === "tin_hussar" && foe.beat === "b-major") foe.guard = w.dream < w.own.west.downs ? BACKWARDS.bare : BACKWARDS.champion;
}

export function stepWest(w: Midnight, dt: number): void {
  if (w.part < P.carousel || w.part > P.backwards) return;
  stepTrain(w, dt);
  stepLine(w, dt);
  stepPools(w, dt);
  stepTins(w, dt);
  stepStair(w, dt);
  stepPins(w);
  stepKey(w, dt);
  stepMajor(w);
}

/** For the machine that plays: what a person sees at a glance here and it does not. Null when it needs no help. */
export function westPilot(w: Midnight, draft: Orders, to: (at: { x: number; z: number }) => Partial<Orders>): Orders | null {
  const { hero, own: { west } } = w;
  const still = { ahead: 0, right: 0, dodge: false };
  // On the train it stays in the middle.
  if (hero.on?.mover === "train" && (west.ride ?? 0) < TRAIN_RIDES && isOn(w, "b-train")) {
    return { ...draft, ...still, ...(flatGap(hero, w.movers.train!.now) > 1 && to(w.movers.train!.now)), dodge: draft.dodge };
  }
  if (isOn(w, "b-tins") && !draft.fire) return { ...draft, ...to(pathAt(w.level, w.s + 2)), dodge: false };
  // It waits at the foot of the stair until the steps are out again.
  if (isOn(w, "b-folding-stair") && w.s > S.stair - 3 && (hero.y < 5 || hero.on?.tag === "stair")) {
    const t = west.folds % FOLDS.every;
    const up = FOLDS.warn + FOLDS.flat;
    if (hero.on?.tag !== "stair") return t > up && t < up + 0.9 ? { ...draft, ...to({ x: STAIR.x, z: STAIR.z }), dodge: false } : { ...draft, ...still, ...(flatGap(hero, { x: STAIR.x, z: -59.4 }) > 0.5 && to({ x: STAIR.x, z: -59.4 })) };
    return { ...draft, ...to({ x: STAIR.x, z: -75 }), dodge: false };
  }
  if (isOn(w, "b-barrel") && hero.on?.tag === "barrel") {
    // Towards the gap of the next row that comes, and on as soon as that is free.
    const next = pinsAt(w.dream).filter(({ x }) => x < hero.x + 0.7).sort((a, b) => b.x - a.x)[0];
    if (!next || hero.x - next.x > 6) return { ...draft, ...to({ x: hero.x - 2, z: next?.gap ?? BARREL.z }), dodge: false };
    return { ...draft, ...(Math.abs(hero.z - next.gap) < 0.5 ? to({ x: hero.x - 2, z: next.gap }) : to({ x: hero.x + (hero.x - next.x < 1.6 ? 1.5 : 0), z: next.gap })), dodge: false };
  }
  // It fights from the plate of the key.
  if (isOn(w, "b-wind")) {
    const far = flatGap(hero, KEY);
    if (far > KEY.plate - 0.7) return { ...draft, ...to(KEY), dodge: draft.dodge };
    if (!draft.fire || far < 1.8) {
      const round = headingTo(KEY, hero) + 0.5;
      return { ...draft, ...to({ x: KEY.x + Math.sin(round) * 2.8, z: KEY.z + Math.cos(round) * 2.8 }), dodge: draft.dodge };
    }
  }
  return null;
}
