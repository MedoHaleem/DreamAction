import { meeting } from "../meets/street";
import { kindOf } from "../bars";
import { FOES } from "../foes";
import { type ChairOwn, SPILL, splash } from "../foes/chair";
import type { Blank } from "../foes/blank";
import { muzzleOf } from "../hits";
import { bring } from "../play";
import { type Arrival, clamp, flatGap, type Foe, headingTo, layZone, type Level, moodOf, type Orders, sees, type Spot, tell, turnTo, type World } from "../world";
import { ALLEY, BUCKETS, CANVAS, DOGS, FLOORS, inFrame, ISLAND, LAMP, LAMP_AT, leadEnd, PAILS, PATH, PAVING, put, ROPES, ROUND, SHEETS, STAIR, STEPS, STREET, STROKES, TABLES, TERRACE, TERRACE_LONG, WALLS, WIPED, YARD } from "./street-plan";
import { alongSpine, bite, clearOf, moveWhite, onSpine, type White, WHITE, wideOf } from "./street-white";

/**
 * The Erased Street. Its rule is the white (`street-white.ts`), and all that is wiped, painted and drawn: whatever has a
 * name in `WIPED` can be taken away, by a Blank's brush or by the white as it passes.
 */

/** What a drawn dog is: still chalk, awake, or smudged once nothing can wake it. */
export type Chalk = "drawn" | "awake" | "smudged";
export interface StreetOwn {
  white: White;
  /** Metres from the start up to which the street is painted, for whoever draws it. */
  drawn: number;
  /** Buckets by their place in `BUCKETS`: the bolts that stand for them, or null once they are empty. Two come down first, and then the other two. */
  buckets: (number | null)[];
  hung: boolean;
  /** The same of those over the round square; there are none before the Chair is at its last. */
  pails: (number | null)[];
  chalk: Chalk[];
  /** When the brush, or the chalk, is ready for its next piece. */
  ready: number;
  /** What each Blank was at a step ago, and how much it has filled itself up in the white. */
  brushes: Map<number, { lunges: boolean; aims: string | null; inside: boolean; times: number; got: number; sank: boolean }>;
  /** Where the bolts of a step ago were, by id: where one ends, something may be wiped. */
  flying: Map<number, Spot & { by: number }>;
  fired: number;
  /** Where shots have gone through a sheet that still hangs: metres to the left and up. */
  holes: Record<string, (readonly [side: number, high: number])[]>;
  was: Spot;
  /** Whoever the level itself has called, and has still to find a place for. */
  due: Coming[];
  /** Where each hound was when it last got on, and for how long it has not. */
  strays: Map<number, { x: number; z: number; t: number }>;
}
/** Somebody who comes as soon as `w.time` is `at`, to the first of its places that lies before him and not too near. */
interface Coming {
  who: Arrival["who"];
  beat: string;
  places: readonly Spot[];
  at: number;
  /** It has been heard behind him already. */
  heard: boolean;
}
type Street = World<StreetOwn>;

/** Nobody comes out nearer to him than this. */
const ROOM = 5.2;
/** Points of shots that a nightmare of a beat stands, whatever its own health is: enough of them live to do what they came for. */
const STANDS: Readonly<Record<string, Partial<Record<Foe["who"], number>>>> = {
  faceless: { blank: 200 }, cover: { blank: 245 }, dogs: { hound: 125 }, paint: { blank: 275, hound: 110 }, sheets: { blank: 275 },
  chalk: { hound: 70 }, terrace: { blank: 275, hound: 115 },
};
/** Behind which piece of a car each Blank of the parked cars gets up. The first thing it does is to wipe that away. */
const HIDES = [{ piece: "car-2-front", side: -2.3, forth: 17.2 }, { piece: "car-3-front", side: 3, forth: 21.6 }] as const;
const HEALS = { rate: 10, most: 12, times: 3 } as const;
const spineOf = (frame: typeof STREET, forth: number, side = 0): number => alongSpine(put(frame, side, forth));
/** How far the white may come before a beat is done: he always keeps room to stand and fight. */
const HOLDS: readonly (readonly [beat: string, far: number])[] = [
  ["faceless", spineOf(CANVAS, 17)], ["cover", spineOf(STREET, 3)], ["dogs", spineOf(STREET, 52)], ["paint", spineOf(STREET, 63)],
  ["sheets", spineOf(ALLEY, 0.5)], ["quiet", spineOf(YARD, -2)], ["chalk", spineOf(YARD, 1)], ["terrace", spineOf(TERRACE, -2)], ["chair", spineOf(TERRACE, TERRACE_LONG - 0.6)],
];
/** Metres along the path where the way comes to a place. */
const pathTo = (at: Spot): number => {
  let [s, best, least] = [0, 0, Infinity];
  PATH.slice(1).forEach((to, i) => {
    const from = PATH[i]!;
    const long = flatGap(from, to);
    const { side, forth } = inFrame({ x: from.x, z: from.z, turn: Math.atan2(to.x - from.x, to.z - from.z) }, at);
    const k = clamp(forth, 0, long);
    const far = Math.hypot(side, forth - k);
    if (far < least) [best, least] = [s + k, far];
    s += long;
  });
  return best;
};
const on = (frame: typeof STREET, side: number, forth: number): number => pathTo(put(frame, side, forth));
const RUN_ENDS = spineOf(STREET, 47.5);

const say = (w: Street, what: string, at: { x: number; y?: number; z: number }): void => void w.events.push({ kind: "own", what, x: at.x, y: at.y ?? 0, z: at.z });
const running = (w: Street, beat: string): boolean => w.beats[beat]!.begun !== null && w.beats[beat]!.done === null;
const isWhite = (w: Street, at: { x: number; z: number }): boolean => clearOf(w.own.white, at) < 0;

/** A Blank looks for the white to fill itself up: `clear` tells how many metres a place lies outside it. It heals there by the level's own rule. */
const blank = { clear: (w: Street, at: Spot): number => clearOf(w.own.white, at) };
const arrive = (who: Arrival["who"], frame: typeof STREET, side: number, forth: number, more: Partial<Arrival> = {}): Arrival => {
  const { x, z } = put(frame, side, forth);
  return { who, x, z, ...(who === "blank" && { own: blank }), ...more };
};

/** Calls somebody by the level's own reasons, in so many seconds. */
function call(w: Street, who: Arrival["who"], beat: string, frame: typeof STREET, places: readonly (readonly [side: number, forth: number])[], wait = 0): void {
  w.own.due.push({ who, beat, places: places.map(([side, forth]) => put(frame, side, forth)), at: w.time + wait, heard: false });
}
function placeFor({ hero }: Street, places: readonly Spot[]): { at: Spot | undefined; seen: boolean } {
  const free = places.filter((at) => flatGap(at, hero) > ROOM);
  const seen = free.find((at) => Math.abs(turnTo(hero.yaw, headingTo(hero, at))) < 1);
  return { at: seen ?? free[0], seen: seen !== undefined };
}
/** They get up where he can see them; if only the place behind him is free, they are heard first. */
function comeOut(w: Street): void {
  const { own } = w;
  for (const one of [...own.due]) {
    if (w.time < one.at) continue;
    const { at, seen } = placeFor(w, one.places);
    if (!at) continue;
    if (!seen && !one.heard) {
      [one.heard, one.at] = [true, w.time + 0.8];
      say(w, "growls", at);
      continue;
    }
    own.due.splice(own.due.indexOf(one), 1);
    bring(w, { who: one.who, x: at.x, z: at.z, ...(one.who === "blank" && { own: blank }) }, one.beat);
  }
}
/** Where a hound comes out again that has run itself fast behind a table or in a corner: rather where nothing stands between it and him. */
const KENNELS: Readonly<Record<string, readonly Spot[]>> = {
  dogs: ([[8.5, 66], [-9.5, 71], [-8, 60.5], [7.5, 57], [0, 74]] as const).map(([side, forth]) => put(STREET, side, forth)),
  paint: ([[8.5, 66], [-9.5, 71], [-8, 60.5], [7.5, 57]] as const).map(([side, forth]) => put(STREET, side, forth)),
  chalk: ([[0, 20], [-8, 24], [8, 26], [-6, 9], [0, 5]] as const).map(([side, forth]) => put(YARD, side, forth)),
  terrace: ([[-0.2, 10.5], [-3, 4.5], [0, 3.5], [3, 15.5], [-3, 15.5]] as const).map(([side, forth]) => put(TERRACE, side, forth)),
};
/** Whoever only walks straight ahead does not find the foot of the laundry stair by himself. */
const FOOT = [put(ALLEY, 6.5, 9.5)];
function stray(w: Street, dt: number): void {
  const { strays } = w.own;
  for (const foe of w.foes) {
    const places = foe.beat === "sheets" ? FOOT : KENNELS[foe.beat];
    if (!places || (foe.beat === "sheets" ? w.hero.y < 0.9 : foe.who !== "hound")) continue;
    const mind = strays.get(foe.id);
    if (!mind || foe.mood !== "chase" || flatGap(mind, foe) > 1.2) {
      strays.set(foe.id, { x: foe.x, z: foe.z, t: 0 });
      continue;
    }
    if ((mind.t += dt) < 3.5) continue;
    const table = TABLES.find((one) => !w.off.has(one.id!) && flatGap(one, foe) < 2.2);
    if (table) {
      // The white takes what is in its way.
      wipe(w, table.id!, { x: table.x, y: 0, z: table.z });
      mind.t = 0;
      continue;
    }
    const open = places.filter((at) => sees(w, at, w.hero, 0.6));
    const at = placeFor(w, open).at ?? placeFor(w, places).at;
    if (!at) continue;
    strays.delete(foe.id);
    getUp(w, foe, at);
  }
}
/** It is gone from where it was, and gets up elsewhere. */
function getUp(w: Street, foe: Foe, at: Spot): void {
  Object.assign(foe, { ...at, home: { ...at }, was: { ...at }, vx: 0, vz: 0, kx: 0, kz: 0, lost: 0, heading: headingTo(at, w.hero) });
  moodOf(foe, "rise");
  tell(w, "rise", foe);
}
/** Nobody of a beat is left, and nobody is still to come. */
const isQuiet = (w: Street, beat: string): boolean => w.beats[beat]!.queue.length === 0 && !w.own.due.some((one) => one.beat === beat) && !w.foes.some((foe) => foe.beat === beat);

// ---------- What each part does ----------

/** Seconds from one stroke of the brush to the next, and before the first of them. */
const [STROKE, WAITS] = [0.95, 1.4];
/** Seconds in which the chalk goes round the stoop on the ground, and from then on from one piece of it to the next. */
export const CHALKS = { outline: 4.4, each: 0.85 } as const;
/** The first strokes are laid just ahead of his feet, and then the street itself. */
function draw(w: Street, dt: number): void {
  const { own, hero, off } = w;
  const { forth } = inFrame(CANVAS, hero);
  // The brush takes its time: he can keep up with it, but not hurry it.
  const show = (id: string, at: Spot): void => {
    if (w.time < own.ready || !off.delete(id)) return;
    own.ready = w.time + STROKE;
    say(w, "stroke", at);
  };
  const next = STROKES.find(({ id }) => off.has(id));
  if (next && forth > next.forth - 5.4) show(next.id, put(CANVAS, next.side, next.forth));
  if (!next && forth > 13) show("street-1", put(CANVAS, 0, 20));
  // Nobody comes before there is ground for him to stand on.
  if (!off.has("street-1")) w.flags.add("street");
  const to = off.has("street-1") ? forth + 7 : off.has("street-2") ? 41 : Infinity;
  if (own.drawn < 200) own.drawn = Math.min(to, own.drawn + (off.has("street-1") ? 8 : 16) * dt);
  // In the yard it is chalk, and what it draws can be walked on.
  const step = STEPS.find(({ id }) => off.has(id));
  const begun = w.beats.quiet!.begun;
  if (!step || begun === null || w.time < begun + CHALKS.outline) return;
  const at = put(YARD, (step.a + step.b) / 2, (step.from + step.to) / 2);
  if (w.time < own.ready || (step !== STEPS[0] && flatGap(at, hero) > 5)) return;
  own.ready = w.time + CHALKS.each;
  off.delete(step.id);
  say(w, "chalked", { ...at, y: step.y + step.rise / 2 });
}

function wipe(w: Street, id: string, at: Spot, how: "wiped" | "faded" | "torn" = "wiped"): void {
  if (w.off.has(id)) return;
  w.off.add(id);
  say(w, how, at);
}
/** What of the cover stands between a brush and him, the nearest to him first. */
function coverOf(w: Street, from: Spot): (typeof WIPED)[number] | null {
  const { hero } = w;
  const [dx, dz] = [hero.x - from.x, hero.z - from.z];
  const long = Math.hypot(dx, dz) || 1;
  let [best, least]: [(typeof WIPED)[number] | null, number] = [null, 3.4];
  for (const wall of WIPED) {
    if (w.off.has(wall.id!) || (wall.tag !== "car" && wall.tag !== "table")) continue;
    const k = clamp(((wall.x - from.x) * dx + (wall.z - from.z) * dz) / (long * long), 0, 1);
    const aside = Math.hypot(wall.x - from.x - dx * k, wall.z - from.z - dz * k);
    // What stands right before the brush goes too, even if he has stepped aside.
    const far = flatGap(wall, from) < 2.2 ? Math.min(3, flatGap(wall, hero)) : flatGap(wall, hero);
    if ((aside < 1.4 || flatGap(wall, from) < 2.2) && far < least) [best, least] = [wall, far];
  }
  return best;
}
/** Every stroke of a brush takes a piece of what he hides behind; flicked paint does so where it lands. */
function brush(w: Street, dt: number): void {
  const { own } = w;
  for (const foe of w.foes) {
    if (foe.who !== "blank") continue;
    if (!own.brushes.has(foe.id)) own.brushes.set(foe.id, { lunges: false, aims: null, inside: false, times: 0, got: 0, sank: false });
    const mind = own.brushes.get(foe.id)!;
    const lunges = foe.mood === "lunge";
    if (lunges && !mind.lunges) {
      const cover = coverOf(w, foe);
      if (cover && flatGap(cover, foe) < 3) wipe(w, cover.id!, { x: cover.x, y: 0.8, z: cover.z });
      mind.aims = cover?.id ?? null;
    }
    mind.lunges = lunges;
    fill(w, foe, mind, dt);
    sink(w, foe, mind);
  }
  const flies = new Set(w.bolts.map(({ id }) => id));
  for (const [id, bolt] of own.flying) {
    if (flies.has(id) || !own.brushes.has(bolt.by)) continue;
    const hit = WIPED.find((wall) => (wall.tag === "car" || wall.tag === "table") && !w.off.has(wall.id!) && flatGap(wall, bolt) < 1.5);
    if (hit) wipe(w, hit.id!, { x: hit.x, y: 0.8, z: hit.z });
  }
  own.flying = new Map(w.bolts.map(({ id, by, x, y, z }) => [id, { by, x, y, z }]));
}
/** What the first Blanks do as they get up, whoever looks on: the lamp goes, and what they stood behind. */
function show(w: Street): void {
  for (const foe of w.foes) {
    if (foe.who !== "blank") continue;
    if (foe.beat === "faceless" && (foe.mood !== "rise" || foe.t > 0.6)) wipe(w, LAMP, { ...put(CANVAS, LAMP_AT.side, LAMP_AT.forth), y: 1.5 });
    if (foe.beat !== "cover" || foe.mood === "rise") continue;
    const hides = HIDES.find(({ side, forth }) => flatGap(put(STREET, side, forth), foe.home) < 0.5);
    const piece = WIPED.find(({ id }) => id === hides?.piece);
    if (piece) wipe(w, piece.id!, { x: piece.x, y: 0.8, z: piece.z });
  }
}
/** Where bare canvas is near, a Blank that has been hurt badly goes into it once, and comes out of it elsewhere. */
const SINKS: Readonly<Record<string, readonly Spot[]>> = {
  faceless: ([[-2.4, 39.8], [2.4, 39.8], [-2.6, 31]] as const).map(([side, forth]) => put(CANVAS, side, forth)),
  terrace: ([[5, 11], [-5, 11], [5, 15.6], [-5, 15.6], [5, 5], [-5, 5]] as const).map(([side, forth]) => put(TERRACE, side, forth)),
};
/** What a point of a shot is worth to it. */
const guardOf = ({ who, beat }: Foe): number => FOES[who].tune.health / (STANDS[beat]?.[who] ?? FOES[who].tune.health);
function sink(w: Street, foe: Foe, mind: { sank: boolean }): void {
  const places = SINKS[foe.beat];
  if (!places || mind.sank || foe.health > FOES.blank.tune.health * 0.5) return;
  // The very first one shows all it can: a stroke, the way back into the canvas, and then its paint from far off.
  const first = foe.beat === "faceless";
  const { own } = foe as Foe<Blank>;
  if (first) foe.guard = 0.35;
  if (first ? own.fresh || foe.mood === "lunge" || foe.mood === "rise" : (foe.mood !== "stagger" && foe.mood !== "flinch") || foe.t < 0.25) return;
  const far = (at: Spot): number => flatGap(at, foe);
  // On the terrace it comes back from the other side.
  const free = places.filter((one) => flatGap(one, w.hero) > ROOM).sort((a, b) => far(b) - far(a));
  const at = free.find((one) => Math.abs(turnTo(w.hero.yaw, headingTo(w.hero, one))) < 0.9) ?? (first ? free[0] : undefined);
  if (!at) return;
  mind.sank = true;
  if (first) [foe.guard, own.waits] = [guardOf(foe), 0];
  say(w, "blank-sinks", foe);
  layZone(w, foe, foe, { kind: "blank-patch", r: 0.9, warn: 0, lasts: 5, damage: 0, slows: 0.5 });
  getUp(w, foe, at);
}
function fill(w: Street, foe: Foe, mind: { inside: boolean; times: number; got: number }, dt: number): void {
  const inside = foe.mood !== "rise" && isWhite(w, foe);
  if (inside && !mind.inside) [mind.times, mind.got] = [mind.times + 1, 0];
  mind.inside = inside;
  const most = FOES.blank.tune.health;
  if (!inside || mind.times > HEALS.times || mind.got >= HEALS.most || foe.health >= most) return;
  if (mind.got === 0) say(w, "blank-fills", foe);
  mind.got += HEALS.rate * dt;
  foe.health = Math.min(most, foe.health + HEALS.rate * dt);
}

/** Lets a bucket down on its rope; the answer is who it is. */
function rope(w: Street, { x, z }: { x: number; z: number }): number {
  const [id, y] = [w.ids++, ROPES];
  w.bolts.push({ id, kind: "bucket", by: -1, x, y, z, was: { x, y, z }, vx: 0, vy: 0, vz: 0, r: 0.42, damage: 0, t: 0, lasts: Infinity, weight: 0, homes: 0, health: 1, leaves: null, ghost: true, push: 0 });
  return id;
}
/** Where it hangs just now: it comes down in a second, and then swings a little. False once it has been shot. */
function swings(w: Street, id: number, at: Spot, i: number): boolean {
  const bolt = w.bolts.find((one) => one.id === id);
  if (!bolt) return false;
  bolt.y = at.y + (ROPES - at.y) * (1 - clamp(bolt.t / 1.1, 0, 1)) ** 2;
  [bolt.x, bolt.z] = [at.x + Math.sin(w.dream * 1.3 + i * 2) * 0.22, at.z + Math.cos(w.dream * 1.1 + i) * 0.16];
  return true;
}
/** Four buckets, and a slab of the bridge for each that is shot. The paint falls on whoever stands below. */
function paint(w: Street): void {
  const { own } = w;
  const letDown = (from: number): void => {
    for (const at of BUCKETS.slice(from, from + 2)) own.buckets.push(rope(w, at));
    say(w, "buckets-hang", BUCKETS[from]!);
  };
  if (running(w, "paint") && !own.hung) {
    own.hung = true;
    call(w, "blank", "paint", STREET, [[2, 74.5], [-6, 73], [6, 60]], 1);
    letDown(0);
  }
  if (!own.hung) return;
  // The other two come down once these are empty.
  if (own.buckets[2] === undefined && own.buckets[0] === null && own.buckets[1] === null) {
    letDown(2);
    call(w, "hound", "paint", STREET, [[-10, 62], [9, 60], [9, 69]], 0.6);
  }
  own.buckets.forEach((id, i) => {
    if (id === null) return;
    const at = BUCKETS[i]!;
    if (swings(w, id, at, i)) return;
    own.buckets[i] = null;
    say(w, "splash", { ...at, y: 0 });
    for (const foe of w.foes) {
      if (flatGap(foe, at) > 3 || foe.mood === "rise" || foe.mood === "held") continue;
      foe.health = Math.max(1, foe.health - 20);
      moodOf(foe, "stagger");
    }
    const slab = PAVING.find((one) => w.off.has(one.id));
    if (!slab) return;
    w.off.delete(slab.id);
    say(w, "paved", put(STREET, slab.side, slab.forth));
  });
  if (own.buckets.length === BUCKETS.length && own.buckets.every((id) => id === null) && isQuiet(w, "paint")) w.flags.add("paved");
}

/** Whether somebody has got up behind a sheet, so that his shadow has been seen on it before it can be shot down. */
function isTold(w: Street, id: string): boolean {
  const i = SHEETS.findIndex((sheet) => sheet.id === id);
  if (i === 0) return true;
  return (i === 1 || w.flags.has(`behind ${SHEETS[i - 1]!.id}`)) && !w.own.due.some(({ beat }) => beat === "sheets") && !w.foes.some(({ beat, mood }) => beat === "sheets" && mood === "rise");
}
/** The first sheet comes down with one shot, the others with the second; or when somebody walks into them. And they catch what is thrown at him. */
function tear(w: Street): void {
  const { own, hero, off } = w;
  const shot = w.fired > own.fired;
  own.fired = w.fired;
  const was = inFrame(ALLEY, own.was);
  const now = inFrame(ALLEY, hero);
  own.was = { x: hero.x, y: hero.y, z: hero.z };
  if (now.forth < -14 || now.forth > 34) return;
  const from = muzzleOf(hero);
  const muzzle = inFrame(ALLEY, { x: from[0], z: from[2] });
  const way = hero.yaw - ALLEY.turn;
  // A shot goes through the first sheet it meets, and no further than whom it hits: the others keep hiding who stands there.
  let through = false;
  const met = shot ? Math.min(...w.foes.filter((foe) => foe.mood !== "rise").map((foe) => inFrame(ALLEY, foe)).filter(({ side, forth }) => forth > muzzle.forth && Math.abs(muzzle.side + Math.tan(way) * (forth - muzzle.forth) - side) < 0.6).map(({ forth }) => forth)) : 0;
  for (const { id, forth, hw } of SHEETS) {
    if (off.has(id)) continue;
    const down = (what: string, side: number, high = 1.5): void => {
      off.add(id);
      say(w, what, { ...put(ALLEY, side, forth), y: high });
    };
    const far = (forth - muzzle.forth) / Math.cos(way);
    if (shot && !through && far > 0 && far < 30 && forth < met) {
      const [side, high] = [muzzle.side + Math.sin(way) * far, from[1] - Math.tan(hero.pitch) * far];
      if (Math.abs(side) < hw && high > 0.4 && high < 2.6) {
        through = true;
        const holes = (own.holes[id] ??= []);
        holes.push([side, high]);
        if ((holes.length > 1 && isTold(w, id)) || id === SHEETS[0]!.id) down("sheet-shot", side, high);
        else say(w, "sheet-holed", { ...put(ALLEY, side, forth), y: high });
        continue;
      }
    }
    // Whoever goes by on the stair does not touch it.
    if (Math.abs(now.side) < STAIR.drop && (Math.abs(now.forth - forth) < 0.6 || (was.forth - forth) * (now.forth - forth) < 0)) {
      down("sheet-pulled", now.side);
      continue;
    }
    const foe = w.foes.find((one) => one.mood !== "rise" && Math.abs(inFrame(ALLEY, one).forth - forth) < kindOf(one).tune.radius + 0.25 && Math.abs(inFrame(ALLEY, one).side) < hw);
    if (foe) {
      down("sheet-pulled", inFrame(ALLEY, foe).side);
      continue;
    }
    for (const bolt of w.bolts) {
      const [before, after] = [inFrame(ALLEY, bolt.was), inFrame(ALLEY, bolt)];
      if (bolt.t >= bolt.lasts || (before.forth - forth) * (after.forth - forth) > 0 || Math.abs(after.side) > hw || bolt.y < 0.5 || bolt.y > 2.5) continue;
      bolt.lasts = bolt.t;
      down("sheet-caught", after.side, bolt.y);
      break;
    }
  }
}

/** Behind each sheet but the first somebody stands, and comes as soon as the one before it is down. */
function hang(w: Street): void {
  if (!running(w, "sheets")) return;
  const once = (sheet: string, who: Arrival["who"], places: readonly (readonly [number, number])[]): void => {
    if (!w.off.has(sheet) || w.flags.has(`behind ${sheet}`)) return;
    w.flags.add(`behind ${sheet}`);
    call(w, who, "sheets", ALLEY, places, 0.3);
  };
  // Always between the same two sheets: from further back it would pull down the one that is to show who comes last.
  once("sheet-2", "blank", [[-2.2, 15.3], [2.4, 15.3], [0.2, 15.4]]);
  if (w.off.has("sheet-3") && isQuiet(w, "sheets")) w.flags.add("hung");
}
/** The dog of the coffee house comes when one of the two others is gone, or grows tired of waiting. */
function dusk(w: Street): void {
  if (!running(w, "terrace")) return;
  const { begun, queue } = w.beats.terrace!;
  if (!w.flags.has("barks") && queue.length === 0 && (w.time - begun! > 7 || w.foes.filter(({ beat }) => beat === "terrace").length < 2)) {
    w.flags.add("barks");
    call(w, "hound", "terrace", TERRACE, [[3, 15.5], [-3, 15.5], [-3, 4], [3, 3]]);
  }
  if (w.flags.has("barks") && isQuiet(w, "terrace")) w.flags.add("dusk");
}
/** As the white gathers itself, the cars he has just passed go, one piece after another. */
function shred(w: Street, dt: number): void {
  if (!running(w, "run")) return;
  const since = w.time - w.beats.run!.begun!;
  if (since > 1.6 || Math.floor(since / 0.09) === Math.floor((since - dt) / 0.09)) return;
  const s = alongSpine(w.hero);
  const next = WIPED.filter(({ id, tag, ...at }) => tag === "car" && id!.startsWith("car-") && !w.off.has(id!) && alongSpine(at) < s - 1.2).sort((a, b) => alongSpine(a) - alongSpine(b))[0];
  if (next) wipe(w, next.id!, { x: next.x, y: 0.8, z: next.z }, "torn");
}

/** Whoever steps over the lead of a drawn dog wakes it. Behind them all the Phone rings, and drives him about among them. */
function wake(w: Street, before: Spot): void {
  const { own, hero } = w;
  if (w.beats.chalk!.done !== null) {
    own.chalk = own.chalk.map((chalk) => (chalk === "drawn" ? "smudged" : chalk));
    return;
  }
  if (!running(w, "chalk")) return;
  const [was, now] = [inFrame(YARD, before), inFrame(YARD, hero)];
  DOGS.forEach((dog, i) => {
    if (own.chalk[i] !== "drawn") return;
    const lead = ({ side, forth }: { side: number; forth: number }): number => forth - dog.forth - dog.slope * (side - dog.side);
    const beyond = (now.side - leadEnd(i, w.dream).side) * -Math.sign(dog.side) > 0.1;
    if (beyond || lead(was) * lead(now) > 0) return;
    own.chalk[i] = "awake";
    // It gets up from its drawing, or behind him when he stands on that.
    const at = flatGap(dog.at, hero) > ROOM ? dog.at : put(YARD, now.side - Math.sign(dog.side) * 6, dog.forth);
    say(w, "chalk-wakes", at);
    bring(w, { who: "hound", x: at.x, z: at.z }, "chalk");
  });
  if (now.forth > DOGS.at(-1)!.forth + 1.2 && isQuiet(w, "chalk")) w.flags.add("yard");
}

/** The white to both sides of the terrace, and around the round square. */
function close(w: Street, dt: number): void {
  const { white } = w.own;
  const chair = w.foes.find((foe) => foe.who === "chair");
  if (running(w, "terrace") && white.sides > WHITE.sides[1]) {
    if (white.sides === WHITE.sides[0]) say(w, "white-closes", put(TERRACE, 0, 6));
    white.sides = Math.max(WHITE.sides[1], white.sides - 0.75 * dt);
  }
  if (!chair || chair.mood === "rise" || (chair as Foe<ChairOwn>).own.phase < FOES.chair.boss!.marks.length) return;
  if (white.ring > WHITE.ring[1]) {
    if (white.ring === WHITE.ring[0]) say(w, "white-closes", ROUND);
    white.ring = Math.max(WHITE.ring[1], white.ring - 0.45 * dt);
  }
  repaint(w, chair as Foe<ChairOwn>, dt);
}
/** Whoever sits in the Chair is seen once paint has fallen on him: so near to a bucket it has to stand. */
const SPLASHED = 5;
/** Seconds that turpentine takes from fresh paint. */
const DISSOLVES = 4;
/** Three buckets over the round square: each gives a piece of ground back to him, and paints the sitter if the Chair stands near. */
function repaint(w: Street, chair: Foe<ChairOwn>, dt: number): void {
  const { own } = w;
  const { white } = own;
  if (own.pails.length === 0) {
    own.pails = PAILS.map((at) => rope(w, at));
    say(w, "buckets-hang", ROUND);
  }
  own.pails.forEach((id, i) => {
    if (id === null || swings(w, id, PAILS[i]!, i)) return;
    own.pails[i] = null;
    const { x, z } = PAILS[i]!;
    white.islands.push({ x, z, from: i, t: 0, left: ISLAND.lasts });
    say(w, "island", { x, z });
    if (flatGap(chair, PAILS[i]!) < SPLASHED) splash(w, chair);
  });
  for (const zone of w.zones) if (zone.kind === "chair-spill") {
    // On fresh paint it only takes the paint; it has none left to spare for him.
    const [on, lands] = [white.islands.some((one) => flatGap(one, w.hero) < wideOf(one)), zone.t < zone.warn && zone.t + dt >= zone.warn];
    zone.damage = on ? 0 : SPILL.damage;
    if (lands) for (const one of white.islands) if (Math.abs(flatGap(one, zone) - (SPILL.r + SPILL.inner) / 2) < (SPILL.r - SPILL.inner) / 2 + ISLAND.r) one.left = Math.max(ISLAND.dries, one.left - DISSOLVES);
  }
  for (const one of white.islands) [one.t, one.left] = [one.t + dt, one.left - dt];
  white.islands = white.islands.filter(({ left }) => left > 0);
}

/** What the white has passed is gone. */
function fade(w: Street): void {
  const { front } = w.own.white;
  for (const wall of WIPED) if (!w.off.has(wall.id!) && alongSpine(wall) < front - 0.4) wipe(w, wall.id!, { x: wall.x, y: 0.8, z: wall.z }, "faded");
  const beyond = alongSpine(w.hero);
  for (const { id, side, forth } of PAVING) {
    const s = spineOf(STREET, forth, side);
    if (w.beats.paint!.done !== null && !w.off.has(id) && s < front - 1.2 && beyond > front + 3) wipe(w, id, put(STREET, side, forth), "faded");
  }
}

function pose(w: Street): void {
  const { front, sides } = w.own.white;
  Object.assign(w.movers.white!.now, onSpine(front));
  for (const [name, hand] of [["white-left", 1], ["white-right", -1]] as const) Object.assign(w.movers[name]!.now, put(TERRACE, hand * sides, TERRACE_LONG / 2));
}

export const street: Level<StreetOwn> = {
  name: "street",
  title: "The Erased Street",
  about: "Somebody is wiping Kamal's street out of the world.",
  parts: [
    { name: "The white", at: 0, line: "Nobody has painted this yet." },
    { name: "Parked cars", at: on(STREET, 0, 2), line: "Nobody comes back for these." },
    { name: "Small square", at: on(STREET, -2, 54.5), line: "The fountain has been dry for years." },
    { name: "Laundry alley", at: on(ALLEY, 0, 0.4), line: "Monday is washing day." },
    { name: "School yard", at: on(YARD, 0, 0.4), line: "The bell has rung. Nobody went in." },
    { name: "Coffee house", at: on(TERRACE, 0, 0.6), line: "One lamp is still lit." },
  ],
  path: PATH,
  floors: FLOORS,
  walls: WALLS,
  movers: {
    white: onSpine(0),
    "white-left": { ...put(TERRACE, WHITE.sides[0], TERRACE_LONG / 2), turn: TERRACE.turn - Math.PI / 2 },
    "white-right": { ...put(TERRACE, -WHITE.sides[0], TERRACE_LONG / 2), turn: TERRACE.turn + Math.PI / 2 },
  },
  off: [...STROKES.map(({ id }) => id), "street-1", "street-2", ...PAVING.map(({ id }) => id), ...STEPS.map(({ id }) => id), "round"],
  gifts: [{ what: "star", ...put(STREET, 9.5, 69) }, { what: "star", ...put(ALLEY, 7, 17.4), y: STAIR.high }, { what: "heart", ...put(YARD, 4.6, 2.6) }, { what: "star", ...put(YARD, 9.6, 21) }],
  meeting,
  beats: [
    { id: "drawn", part: 0, at: 0, idea: "The street paints itself, a few metres ahead of his feet.", says: "Walk. The street will follow.", until: { flag: "street" } },
    {
      id: "faceless", part: 0, after: "drawn", at: 19, idea: "The first Blank steps out of the canvas and wipes the lamp post beside it away.", says: "It has no face, and wants none near.",
      comes: [arrive("blank", CANVAS, -3, 30.4, { heading: Math.PI })], then: { adds: ["street-2"] },
    },
    {
      id: "cover", part: 1, at: on(STREET, 0, 5), idea: "Every stroke of a brush takes a piece of the car he stands behind.", says: "Nothing here lasts.",
      comes: HIDES.map(({ side, forth }, i) => arrive("blank", STREET, side, forth, { after: i * 0.8 })), then: { removes: ["cart"] },
    },
    { id: "run", part: 1, after: "cover", idea: "The white leaps ahead: through rows of cars, with gaps that change sides.", says: "Run.", until: { reach: on(STREET, 0, 49) } },
    {
      id: "dogs", part: 2, after: "run", at: on(STREET, -4, 57), idea: "Two Hounds circle and only come from behind; the fountain keeps his back free.", says: "Keep something at your back.",
      comes: [arrive("hound", STREET, 8.5, 66), arrive("hound", STREET, -9.5, 72, { after: 0.8 })],
    },
    {
      id: "paint", part: 2, after: "dogs", idea: "Four hanging buckets hold the paint for the bridge that leads out.", says: "There is still paint in the buckets.",
      until: { flag: "paved" }, then: { adds: PAVING.map(({ id }) => id) },
    },
    {
      id: "sheets", part: 3, after: "paint", at: on(ALLEY, 0, 1.6), idea: "Shadows on the washing show who comes, and a shot tears a sheet down.", says: "Someone is hanging behind the washing.",
      comes: [arrive("blank", ALLEY, 1.6, 11.4), arrive("eyewall", ALLEY, -4.25, 15.1, { y: 0.3, heading: ALLEY.turn + Math.PI / 2, own: { hangs: true } })], until: { flag: "hung" }, then: { removes: ["yard-gate"] },
    },
    { id: "quiet", part: 4, after: "sheets", at: on(YARD, 0, 1), idea: "Quiet: chalk drawings that move a little, and an old man on a chair.", until: { reach: on(YARD, 7.9, 16.5) } },
    {
      id: "chalk", part: 4, after: "quiet", idea: "Drawn dogs step out of the ground when he crosses their leads.", says: "Mind their leads.",
      comes: [arrive("earhorn", YARD, -8, 30.7)], until: { flag: "yard" }, then: { removes: ["far-gate"] },
    },
    {
      id: "terrace", part: 5, after: "chalk", at: on(TERRACE, 0, 2), idea: "The white on both sides leaves eight metres between the tables.", says: "It is coming in from the sides.",
      comes: [arrive("blank", TERRACE, 1.7, 12.4), arrive("latchjaw", TERRACE, -2, 15, { after: 0.8 })], until: { flag: "dusk" }, then: { adds: ["round"] },
    },
    { id: "chair", part: 5, after: "terrace", at: on(TERRACE, 0, 18.5), idea: "The Empty Chair, on a round square that the white makes smaller.", says: "Somebody kept this seat for you.", comes: [arrive("chair", TERRACE, 0, 33, { own: { middle: ROUND } })] },
  ],
  calls: ["hound"],
  rules: {
    create(w) {
      const past = w.part > 0;
      if (w.part > 4) for (const { id } of STEPS) w.off.delete(id);
      if (past) for (const id of [...STROKES.map((one) => one.id), "street-1"]) w.off.delete(id);
      const s = alongSpine(w.hero);
      const hold = HOLDS.find(([beat]) => w.beats[beat]!.done === null);
      const white: White = { front: Math.min(s - WHITE.behind, hold?.[1] ?? Infinity), speed: 0, sides: WHITE.sides[0], ring: WHITE.ring[0], islands: [], gathers: null, runs: false, inside: 0 };
      const { x, y, z } = w.hero;
      const own: StreetOwn = { white, drawn: past ? Infinity : 4, buckets: [], hung: false, pails: [], chalk: DOGS.map(() => "drawn"), ready: WAITS, brushes: new Map(), flying: new Map(), fired: 0, holes: {}, was: { x, y, z }, due: [], strays: new Map() };
      w.own = own;
      // What it had passed before he began this part is long gone.
      for (const wall of WIPED) if (alongSpine(wall) < white.front) w.off.add(wall.id!);
      pose(w);
      return own;
    },
    step(w, dt) {
      const { own } = w;
      const before = own.was;
      draw(w, dt);
      for (const foe of w.foes) foe.guard ??= guardOf(foe);
      show(w);
      brush(w, dt);
      paint(w);
      wake(w, before);
      tear(w);
      hang(w);
      dusk(w);
      shred(w, dt);
      comeOut(w);
      stray(w, dt);
      if (running(w, "run") && !w.flags.has("leapt")) {
        w.flags.add("leapt");
        own.white.gathers = WHITE.gathers;
        say(w, "white-gathers", onSpine(own.white.front));
      }
      // Only the Chair's fight does not hold it: then it takes the terrace, and leaves him the round square.
      const waits = w.time < WHITE.starts || w.level.beats.some(({ id }) => id !== "chair" && running(w, id) && (w.beats[id]!.queue.length > 0 || w.foes.some(({ beat }) => beat === id)));
      moveWhite(w, own.white, dt, { far: HOLDS.find(([beat]) => w.beats[beat]!.done === null)?.[1] ?? own.white.front, waits, runTo: RUN_ENDS });
      close(w, dt);
      fade(w);
      bite(w, own.white, dt);
      pose(w);
    },
  },
  /** It sees the white and keeps out of it, as anybody would. */
  pilot(w, draft): Orders {
    const { hero, own } = w;
    // Beyond the rim of the round square there is no ground to flee to, however far the white is from there.
    const after = (way: number, far: number): number => {
      const at = { x: hero.x + Math.sin(way) * far, z: hero.z + Math.cos(way) * far };
      return inFrame(TERRACE, at).forth > TERRACE_LONG + 0.2 && flatGap(at, ROUND) > ROUND.r ? -99 : clearOf(own.white, at);
    };
    const here = clearOf(own.white, hero);
    const moves = Math.hypot(draft.ahead, draft.right) > 0;
    const way = draft.yaw + Math.atan2(-draft.right, draft.ahead);
    if (here > 0.8 && (!moves || after(way, 1.4) > 0.3)) return draft;
    const free = [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1, Math.PI].map((turn) => way + turn).reduce((a, b) => (after(b, 1.4) > after(a, 1.4) + 0.2 ? b : a));
    const d = free - draft.yaw;
    return { ...draft, ahead: Math.cos(d), right: -Math.sin(d) };
  },
};
