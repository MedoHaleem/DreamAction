import { kindOf } from "../bars";
import { deal } from "../blows";
import type { Floor } from "../ground";
import { walk } from "../ground";
import { clamp, flatGap, hurt, smooth, type Spot } from "../world";
import { BEAM, BOARDS, LOADS, OVERHEAD, ROOF, SEA, SHIP, STACKS, WAVES } from "./opera-beyond";
import { ballAt } from "./opera-thunder";
import { S, THUNDER } from "./opera-plan";
import { foeOf, hangOver, isDone, isOn, isShot, type Knot, type Opera, say, strikeAll, tie, untie, watch, type Weight } from "./opera-tools";

/** What the second detour does: stacks that run along their rails, a sea of boards, a deck that tips, boards that leap over the thunder, two weights and a beam of light. */
export interface Beyond {
  /** The brake of each stack, and at which end of its rail it stands: 0 where it began, 1 at the other. */
  brakes: Knot[];
  at: number[];
  /** The deck of the ship. Every night has its own, for it tips. */
  deck: Floor;
  /** How far it is tipped, -1 to 1: 1 is down at the stern, where he comes on board. */
  tilt: number;
  tips: number;
  /** How many notes of her aria the golden stair has sung. */
  sung: number;
  loads: Weight[];
}
/** Seconds after which the brake of a stack that has run is set again. */
const AGAIN = 3.5;

export function openBeyond(w: Opera): Beyond {
  const deck = { ...w.floors.find(({ tag }) => tag === "ship")! };
  w.floors = w.floors.map((floor) => (floor.tag === "ship" ? deck : floor));
  return { brakes: STACKS.map(() => null), at: STACKS.map(() => 0), deck, tilt: 0, tips: 0, sung: 0, loads: LOADS.map(() => ({ bolt: null, fell: null })) };
}

/** Where the brake of a stack hangs: at the end from which it will run. */
export const brakeAt = (w: Opera, i: number): Spot => ({ x: w.movers[STACKS[i]!.id]!.now.x, y: STACKS[i]!.high + 0.35, z: STACKS[i]!.z });
/** A shot brake lets a stack run along its line, over whoever stands in it. */
function slide(w: Opera, dt: number): void {
  const own = w.own.beyond;
  const on = isOn(w, "staves");
  STACKS.forEach((stack, i) => {
    const { now } = w.movers[stack.id]!;
    if (on) own.brakes[i] ??= { bolt: tie(w, brakeAt(w, i)) };
    if (watch(w, own.brakes, i, brakeAt(w, i), dt)) {
      own.at[i] = 1 - own.at[i]!;
      say(w, "stack-runs", { x: now.x, y: 1.5, z: stack.z });
    }
    const brake = own.brakes[i];
    if (!isShot(brake)) {
      if (!on && brake) untie(w, own.brakes, i);
      return;
    }
    const [from, to] = own.at[i] ? [stack.x, stack.to] : [stack.to, stack.x];
    const before = now.x;
    now.x = from + (to - from) * smooth(0, stack.seconds, brake.fell);
    const way = Math.sign(to - from);
    if (Math.abs(now.x - before) > 1e-4) {
      const front = now.x + way * stack.hw;
      const met = (one: Spot, r: number): boolean => one.y < stack.high && Math.abs(one.z - stack.z) < stack.hd + r && (one.x - front) * way > -1 && (one.x - front) * way < r + 0.35;
      if (met(w.hero, 0.32) && hurt(w, stack.damage, { x: front, y: 1, z: stack.z })) [w.hero.kx, w.hero.kz] = [way * 8, 0];
      for (const foe of [...w.foes]) {
        if (foe.mood === "rise" || !met(foe, kindOf(foe).tune.radius) || w.dream - (own.at.length && (w.own.struck.get(foe.id) ?? -9)) < 1) continue;
        w.own.struck.set(foe.id, w.dream);
        say(w, "mass-hit", foe);
        deal(w, foe, "mass", { points: stack.points, way: [way, 0, 0], push: 9 });
      }
    } else if (brake.fell > AGAIN) own.brakes[i] = null;
  });
}

/** Where the crests of a row of waves are now. */
export function crestsAt(i: number, dream: number): Spot[] {
  const { z, way, speed, apart, phase } = WAVES[i]!;
  const wide = apart * 2;
  return [0, 1].map((n) => {
    const along = (((phase + n * apart + dream * speed) % wide) + wide) % wide;
    return { x: SEA.x + way * (along - apart), y: 0.55, z };
  });
}
function rollSea(w: Opera): void {
  if (w.s < S.quay || w.s > S.noises) return;
  WAVES.forEach(({ r, damage, points, push, way }, i) => {
    for (const crest of crestsAt(i, w.dream)) strikeAll(w, crest, r, damage, points, { x: way * push, z: 0 });
  });
}
/** The deck tips from end to end, and everything on it slides. */
function tip(w: Opera, dt: number): void {
  const own = w.own.beyond;
  const on = isOn(w, "shipwreck");
  if (on) own.tips += dt;
  const wish = on ? Math.sin((own.tips / SHIP.period) * Math.PI * 2) : 0;
  own.tilt += clamp(wish - own.tilt, -dt * 0.9, dt * 0.9);
  [own.deck.y, own.deck.rise] = [SHIP.y - own.tilt * SHIP.tips, own.tilt * SHIP.tips * 2];
  if (Math.abs(own.tilt) < 0.25) return;
  for (const body of [w.hero, ...w.foes]) {
    if (body.on !== own.deck || (body !== w.hero && kindOf(body as typeof w.foes[number]).tune.rooted)) continue;
    const [r, tall] = body === w.hero ? [0.32, 1.75] : [kindOf(body as typeof w.foes[number]).tune.radius, kindOf(body as typeof w.foes[number]).tune.tall];
    walk(w, body, 0, -own.tilt * SHIP.slides, r, tall, dt);
  }
}
/** Over the thunder room: where a ball rolls below, the boards leap. */
function leapBoards(w: Opera): void {
  const { hero } = w;
  if (w.s < S.over || w.s > S.store || hero.y < ROOF.y - 0.4) return;
  THUNDER.lanes.forEach((z, lane) => {
    const { at } = ballAt(lane, w.dream);
    if (!at || hero.on?.tag !== "roof" || Math.hypot(hero.x - at.x, hero.z - z) > BOARDS.reach || !hurt(w, BOARDS.damage, { x: at.x, y: ROOF.y, z })) return;
    [hero.kx, hero.kz] = [0, Math.sign(hero.z - z || 1) * 5];
    say(w, "mass-hit", hero);
  });
}
export const beamAt = (dream: number): Spot => {
  const turn = (dream / BEAM.period) * Math.PI * 2;
  return { x: OVERHEAD.x + Math.sin(turn) * BEAM.round, y: OVERHEAD.y, z: OVERHEAD.z + Math.cos(turn) * BEAM.round };
};
function shine(w: Opera): void {
  if (!isOn(w, "limelight")) return;
  const beam = beamAt(w.dream);
  for (const foe of w.foes) if (foe.beat === "limelight") foe.guard = flatGap(foe, beam) < BEAM.r + 0.4 ? 1 : BEAM.beside;
}

/** The Ear-Horn of the house stands more than another, and the weights over the store are its undoing. */
export const CHAMPION = 0.65;
function listen(w: Opera, dt: number): void {
  const horn = foeOf(w, "earhorn", "listener");
  if (horn) horn.guard = CHAMPION;
  if (!horn && isDone(w, "listener") && w.own.beyond.loads.every(({ bolt }) => bolt === null)) return;
  hangOver(w, LOADS, w.own.beyond.loads, horn, horn?.mood !== "rise", dt, (load) => {
    if (horn) deal(w, horn, "mass", { points: load.points });
  });
}

/** The golden stair sings her aria under his feet, a note for every so many metres, and has none for the last of them. */
export const ARIA = { from: S.revue + 22, each: 2, notes: 12 } as const;
function sing(w: Opera): void {
  const own = w.own.beyond;
  if (!isOn(w, "encore")) return;
  const due = Math.min(ARIA.notes, Math.floor((w.s - ARIA.from) / ARIA.each) + 1);
  if (own.sung >= due) return;
  own.sung++;
  say(w, own.sung < ARIA.notes ? "note" : "no-note", w.hero);
}

export function playBeyond(w: Opera, dt: number): void {
  if (w.s < S.behind || w.s > S.terrace) return;
  slide(w, dt);
  rollSea(w);
  tip(w, dt);
  leapBoards(w);
  shine(w);
  sing(w);
  listen(w, dt);
}
