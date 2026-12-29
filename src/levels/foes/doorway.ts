import { kindOf } from "../bars";
import { castRay, footing, isClear, pushOut } from "../ground";
import { face, gapTo, go, plainMind } from "../minds";
import { bring } from "../play";
import { ahead, blow, clamp, type Foe, type FoeKind, type FoeName, flatGap, headingTo, hurt, moodOf, PLAIN, sees, type Spot, turnTo, type Volume, type World } from "../world";
import { shapes } from "./doorway-shapes";
import { DOORWAY_ACTS as ACTS, LOCK, onFrame, onLeaf, SITS, type Stance, stanceOf } from "./doorway-stance";
import { FOES } from "./index";
import { dangerOf, isBefore, strikesAt } from "./night-terror";

/**
 * The Doorway lets others in. It sets itself down on the floor, its back to a wall if one is near, knocks three times and opens; and for as
 * long as it stands open and he is before it, small ones come out of it, one after the other. A shot at the amber lock slams it: whoever was
 * halfway through is lost, and it stands dazed for two seconds and takes half as much again of every blow. Shut it is all oak, and shots do
 * little to it: what counts is when it stands open, is dazed, or has shoved and not yet found its feet, and all the time once nobody is left. Whoever gets behind it sees no
 * door, and nobody comes: it turns slowly. Up close it shoves with both arms. Once all have come that may, it only shoves.
 *
 * What an arrival may say in `own`:
 * - `brings`: how many may come through it in its whole life, the lost ones counted; 5 when left out, 12 at the most, and 0 for none.
 * - `atOnce`: how many of those may be alive at a time; 3 when left out, 1 to 5.
 * - `guest`: who comes, by name; "teeth" when left out. No boss, and no Doorway. `guestOwn`: what is passed on to them as their `own`.
 * - `sleeps`: metres. Until he is so near, or shoots it, it stands there as a door like any other, and nothing gives it away.
 * - `stays: true`: sits where it arrived, shut, looks where its arrival looked (`heading`), and never gets up: a door in a ring or a row.
 * - `waits: true`: opens only when the level says so, each time with `letIn(foe)`: with a breath, a bell.
 * - `turns: true`: of all in its beat that say so only one stands open at a time, the one that has been shut for longest next.
 * - `hollow: true`: one sees and shoots through it while it stands open: no darkness behind the leaf, and no boards.
 * A level whose arrivals say none of that still has to name the guests in its `calls` (`calls: ["teeth"]`), or they are not drawn;
 * they belong to the beat of the Doorway, which is over only when they have fallen too, and count among its `most`.
 */
export const DOORWAY = {
  brings: 5, atOnce: 3, guest: "teeth",
  /** Seconds from the leaf standing open until one begins to come, what it needs to come through, and until the next begins. */
  comes: 1, between: 0.45, most: 2,
  /** Seconds after which one that came can do something, at the least, and metres before the door where it stands then. */
  finds: 0.8, before: 1.1,
  /** Metres from him at which it sets itself down, seconds before it does so again, and radians a second by which it turns. */
  from: [2.7, 11], again: 4.2, turns: 1.15,
  /** What a blow counts while it is dazed, and what a shot does while its leaf is shut and somebody is still to come. */
  dazed: 1.5, shut: 0.25,
  /** The shove: radians to either side of where it looks, and how hard it throws him. */
  wide: 0.5, push: 7,
  /** How far behind itself it looks for a wall. */
  wall: 2.4,
} as const;

type Stage = "sleep" | "knock" | "open" | "shut" | "slammed";
export interface Doorway {
  guest: FoeName;
  guestOwn: Record<string, unknown>;
  brings: number;
  atOnce: number;
  sleeps: number;
  stays: boolean;
  waits: boolean;
  turns: boolean;
  hollow: boolean;
  /** The page gives nobody away who hides. */
  hides: boolean;
  /** What it is at besides coming, shoving and reeling, and for how many seconds. */
  stage: Stage | null;
  s: number;
  /** The level has called, a shot has met its lock while it stood open, or something has woken it. */
  called: boolean;
  slam: boolean;
  woken: boolean;
  /** Seconds since somebody began to come through, or null; how many came this time, and the second at which the next one may. */
  through: number | null;
  came: number;
  next: number;
  guests: number[];
  /** Seconds before it may set itself down again, and for which it has been walking backwards to a wall. */
  rests: number;
  backs: number;
  /** When it last opened, and whether only the others keep it from doing so. */
  opened: number;
  ready: boolean;
}
type Door = Foe<Doorway>;

/** Tells one that `waits` to open as soon as it can. The answer says whether it may still bring anybody. */
export function letIn(foe: Door): boolean {
  foe.own.called = true;
  return foe.own.brings > 0;
}
/** Those that came through it and are still there. */
export const guestsOf = (w: World, foe: Door): readonly Foe[] => w.foes.filter(({ id }) => foe.own.guests.includes(id));
const says = (w: World, what: string, at: Spot, up = 0): void => void w.events.push({ kind: "own", what: `doorway ${what}`, x: at.x, y: at.y + up, z: at.z });

/** Its own metres: how far he is before it, and to its left. */
const seenFrom = (foe: Foe, at: { x: number; z: number }): { forth: number; left: number } => {
  const [dx, dz, sin, cos] = [at.x - foe.x, at.z - foe.z, Math.sin(foe.heading), Math.cos(foe.heading)];
  return { forth: dx * sin + dz * cos, left: dx * cos - dz * sin };
};
const isFront = (w: World, foe: Foe): boolean => seenFrom(foe, w.hero).forth > 0;

/** Where somebody would come out, or null where a wall, an edge or he himself is in the way. */
function wayOut(w: World, foe: Door): Spot | null {
  const { tune } = FOES[foe.own.guest];
  const at = ahead(foe, DOORWAY.before, 0.16);
  const r = tune.radius + 0.06;
  const under = footing(w, at);
  if (!under || Math.abs(under.y - foe.y) > 0.6) return null;
  for (const [x, z] of [[r, 0], [-r, 0], [0, r], [0, -r]] as const) {
    const edge = footing(w, { x: at.x + x, y: under.y, z: at.z + z });
    if (!edge || Math.abs(edge.y - under.y) > 0.45) return null;
  }
  for (const up of [0.45, 1.1]) if (!isClear(w, [foe.x, foe.y + up, foe.z], [at.x + Math.sin(foe.heading) * r, under.y + up, at.z + Math.cos(foe.heading) * r])) return null;
  if (pushOut(w, { ...at, y: under.y }, r, tune.tall)) return null;
  return { ...at, y: under.y };
}

function begins(w: World, foe: Door, stage: Stage | null): void {
  const { own } = foe;
  [own.stage, own.s, own.slam, own.through] = [stage, 0, false, null];
  if (stage === null) return moodOf(foe, "chase");
  moodOf(foe, "rest");
  if (stage === "open") [own.came, own.next, own.opened, own.called] = [0, ACTS.open.wide, w.dream, false];
  if (stage !== "sleep") says(w, stage, foe, 1);
}
/** The leaf flies to. Whoever was on the way is lost. */
function slams(w: World, foe: Door): void {
  const { own } = foe;
  if (own.through !== null) {
    own.brings--;
    says(w, "loses", ahead(foe, 0.35, 0.1, 0.5));
  }
  begins(w, foe, "slammed");
}
function lets(w: World, foe: Door, at: Spot): void {
  const { own } = foe;
  const one = bring(w, { who: own.guest, ...at, y: at.y, heading: headingTo(at, w.hero), own: own.guestOwn }, foe.beat);
  one.t = Math.min(0, kindOf(one).tune.rise - DOORWAY.finds);
  own.brings--;
  own.came++;
  own.guests.push(one.id);
  own.through = null;
  own.next = own.s + DOORWAY.between;
  says(w, "brings", one, 0.4);
}
/** One step of standing open. */
function stands(w: World, foe: Door, dt: number): void {
  const { own } = foe;
  if (own.through !== null) {
    own.through += dt;
    if (own.through < DOORWAY.comes) return;
    const at = wayOut(w, foe);
    // Whoever finds the way blocked waits on the sill for a moment, and goes back in.
    if (at && flatGap(at, w.hero) > 0.75) return lets(w, foe, at);
    if (own.through > DOORWAY.comes + 0.9) begins(w, foe, "shut");
    return;
  }
  const may = own.brings > 0 && own.came < DOORWAY.most && guestsOf(w, foe).length < own.atOnce;
  if (may && own.s >= own.next && isFront(w, foe) && wayOut(w, foe)) {
    own.through = 0;
    says(w, "comes", foe, 0.5);
    return;
  }
  if ((!may && own.s >= own.next + 0.25) || own.s >= own.next + 1.4 || own.s >= ACTS.open.most) begins(w, foe, "shut");
}
/** Whether it is busy with its door in this step, and has nothing else in mind. */
function isBusy(w: World, foe: Door, dt: number): boolean {
  const { own } = foe;
  if (own.stage === null) return false;
  if (foe.mood === "stagger") {
    // A card shakes it. While its leaf is open that slams it as well as a shot does.
    if (own.stage === "open") slams(w, foe);
    else if (own.stage === "sleep") own.woken = true;
    else if (own.stage !== "slammed") {
      [own.stage, own.rests] = [null, 1.5];
      return false;
    }
  } else if (own.slam) slams(w, foe);
  own.s += dt;
  [foe.vx, foe.vz] = [0, 0];
  switch (own.stage) {
    case "sleep":
      if (own.woken || (gapTo(w, foe) < own.sleeps && Math.abs(w.hero.y - foe.y) < 3)) {
        [own.hides, own.rests] = [false, 0.5];
        if (own.stays) begins(w, foe, null);
        else {
          own.stage = null;
          moodOf(foe, "rise");
          foe.t = ACTS.rise.door;
        }
        says(w, "wakes", foe, 1);
        return true;
      }
      break;
    case "knock":
      if (own.s >= ACTS.knock.lasts) begins(w, foe, "open");
      break;
    case "open":
      stands(w, foe, dt);
      break;
    case "shut":
      if (own.s < (own.stays ? 0.55 : ACTS.shut.lasts)) break;
      own.rests = DOORWAY.again;
      begins(w, foe, null);
      return true;
    case "slammed":
      if (own.s < (own.stays ? ACTS.slammed.wakes : ACTS.slammed.lasts)) break;
      own.rests = DOORWAY.again * 0.7;
      begins(w, foe, null);
      return true;
  }
  if (own.stage !== null) [foe.mood, foe.t, foe.rests] = ["rest", own.s, 99];
  return true;
}

/** Whether nothing but the others of its kind keeps it from setting itself down now. */
function mayOpen(w: World, foe: Door): boolean {
  const { own } = foe;
  const [least, most] = DOORWAY.from;
  const gap = gapTo(w, foe);
  if (own.brings <= 0 || own.rests > 0 || guestsOf(w, foe).length >= own.atOnce || (own.waits && !own.called)) return false;
  if (gap < least || gap > (own.stays || own.called ? 18 : most) || Math.abs(w.hero.y - foe.y) > 1.8) return false;
  const aside = Math.abs(turnTo(foe.heading, headingTo(foe, w.hero)));
  return aside < (own.stays ? 1.3 : 0.4) && sees(w, foe, w.hero) && wayOut(w, foe) !== null;
}
/** Of those that take turns: whether it is this one's. */
function isNext(w: World, foe: Door): boolean {
  if (!foe.own.turns) return true;
  const others = (w.foes as Door[]).filter((one) => one !== foe && one.who === "doorway" && one.beat === foe.beat && one.own.turns);
  return others.every(({ id, own }) => own.stage !== "knock" && own.stage !== "open" && (!own.ready || own.opened > foe.own.opened || (own.opened === foe.own.opened && id > foe.id)));
}
/** Metres from its back to a wall there, if that is near enough and the floor goes as far. */
function wallBehind(w: World, foe: Foe): number | null {
  const { far, what } = castRay(w, [foe.x, foe.y + 1, foe.z], [-Math.sin(foe.heading), 0, -Math.cos(foe.heading)], DOORWAY.wall, { floors: false });
  if (!what) return null;
  const at = ahead(foe, -Math.max(0, far - doorway.tune.radius));
  return footing(w, at) ? far : null;
}
/** Walks backwards to a wall if there is one. The answer says whether it is still at it. */
function backsUp(w: World, foe: Door, dt: number): boolean {
  const wall = foe.own.stays ? null : wallBehind(w, foe);
  if (wall === null || wall < doorway.tune.radius + 0.1 || foe.own.backs > 2.2) return false;
  foe.own.backs += dt;
  go(foe, foe.heading, -0.62);
  return true;
}

/** Its boards: up and down the frame as four columns of balls, and the leaf by itself while it stands open. */
const BOARDS: readonly Spot[] = [-0.42, -0.14, 0.14, 0.42].flatMap((x) => [0.74, 0.97, 1.2, 1.43, 1.66, 1.89, 2.1].map((y) => ({ x, y, z: 0 }))).concat([{ x: -0.24, y: 2.3, z: 0 }, { x: 0.24, y: 2.3, z: 0 }, { x: 0, y: 2.32, z: 0 }, { x: 0, y: 2.52, z: 0 }]);
const LEAF: readonly Spot[] = [0.18, 0.42, 0.64].flatMap((along) => [0.8, 1.1, 1.4, 1.7, 2].map((y) => ({ x: -0.39 + along, y, z: 0.02 })));
const LEGS: readonly (Spot & { r: number })[] = [-1, 1].flatMap((s) => [{ x: s * 0.62, y: 0.7, z: 0.02, r: 0.14 }, { x: s * 0.75, y: 0.46, z: 0.1, r: 0.13 }, { x: s * 0.68, y: 0.24, z: 0, r: 0.1 }]);
const ACT_OF = { sleep: "waits", knock: "knock", open: "open", shut: "shut", slammed: "slammed" } as const;

/** Shut, with somebody still behind it, and standing firm. */
const isShut = ({ mood, own }: Door): boolean => own.brings > 0 && (own.stage === null ? mood === "rise" || mood === "chase" || mood === "windup" : own.stage === "knock" || own.stage === "sleep");
/** Its stance just now, for its rules and for whoever has to know where its lock is. */
export function stanceNow(foe: Door, w: World): Stance {
  const { act, t } = doorway.doing(foe, w);
  return stanceOf(act, t ?? 0);
}
const inWorld = (foe: Foe, { x, y, z }: Spot): Spot => ahead(foe, z, x, y);
/** Where its lock is, in the world. */
export const lockOf = (foe: Door, w: World): Spot => {
  const stance = stanceNow(foe, w);
  return inWorld(foe, onFrame(onLeaf(LOCK, stance.leaf), stance));
};
/** Whether its frame stands between him and the lock. */
function isBehind(w: World, foe: Foe, lock: Spot): boolean {
  const [he, it] = [seenFrom(foe, w.hero), seenFrom(foe, lock)];
  if (he.forth > 0.05) return false;
  const k = (0 - he.forth) / (it.forth - he.forth || 1);
  return Math.abs(he.left + (it.left - he.left) * k) < 0.56;
}

export const doorway: FoeKind = {
  says: "Oak shrugs off your shots while shut — wait for it to open, then shoot the amber lock.",
  tune: {
    ...PLAIN, heavy: true, tall: 2.6, radius: 0.58, weakRadius: 0.17, faces: 1, health: 210, speed: 1.7, rise: ACTS.rise.lasts,
    near: 2.1, ring: 5, windup: ACTS.windup, lunge: ACTS.shove.lasts, lungeSpeed: 0, reach: 2.1, stops: 0, damage: 11, rest: ACTS.rest, flinch: ACTS.flinch, stagger: ACTS.stagger, kick: 0.5,
  },
  shapes,
  starts(_, foe, { brings = DOORWAY.brings, atOnce = DOORWAY.atOnce, guest = DOORWAY.guest, guestOwn = {}, sleeps = 0, stays = false, waits = false, turns = false, hollow = false }) {
    const kind = FOES[guest as FoeName] as FoeKind | undefined;
    const who = kind && !kind.boss && guest !== "doorway" ? (guest as FoeName) : DOORWAY.guest;
    foe.own = {
      guest: who, guestOwn: guestOwn as Record<string, unknown>, brings: clamp(Math.round(Number(brings)), 0, 12), atOnce: clamp(Math.round(Number(atOnce)), 1, 5), sleeps: Number(sleeps),
      stays: Boolean(stays), waits: Boolean(waits), turns: Boolean(turns), hollow: Boolean(hollow), hides: Number(sleeps) > 0,
      stage: Number(sleeps) > 0 ? "sleep" : null, s: 0, called: false, slam: false, woken: false, through: null, came: 0, next: 0, guests: [], rests: 0.6, backs: 0, opened: -1, ready: false,
    } satisfies Doorway;
  },
  volumes(foe: Door, w) {
    const stance = stanceNow(foe, w);
    const { leaf, down } = stance;
    const list: Volume[] = [];
    const add = (at: Spot, r: number): void => void list.push({ ...inWorld(foe, at), r });
    const open = leaf > 0.5;
    for (const at of BOARDS) if (!(open && foe.own.hollow && Math.abs(at.x) < 0.3 && at.y < 2.3)) add(onFrame(at, stance), 0.165);
    if (open) for (const at of LEAF) add(onFrame(onLeaf(at, leaf), stance), 0.14);
    // Folded away beside it, its legs are no higher than a sill.
    for (const { r, ...at } of LEGS) add({ x: at.x * (1 + 0.3 * Math.min(1, down / SITS)), y: at.y, z: at.z + stance.forth * 0.5 }, r);
    const lock = lockOf(foe, w);
    if (!isBehind(w, foe, lock)) list.push({ ...lock, r: doorway.tune.weakRadius, weak: true });
    return list;
  },
  takes(_, foe: Door, { points, weak, by }) {
    const { own } = foe;
    if (own.stage === "sleep") own.woken = true;
    if (weak && own.stage === "open") own.slam = true;
    return points * (own.stage === "slammed" ? DOORWAY.dazed : by === "shot" && isShut(foe) ? DOORWAY.shut : 1);
  },
  danger: dangerOf(ACTS.windup, ACTS.shove.hits),
  think(w, foe: Door, dt) {
    const { own } = foe;
    const { hero } = w;
    own.guests = own.guests.filter((id) => w.foes.some((one) => one.id === id));
    own.ready = false;
    if (isBusy(w, foe, dt)) return;
    own.rests = Math.max(0, own.rests - dt);
    if (foe.mood === "lunge") {
      if (!strikesAt(foe, ACTS.shove.hits)) return;
      blow(w, foe, ahead(foe, 1.4, 0, 1.2));
      if (isBefore(w, foe, doorway.tune.reach, DOORWAY.wide)) hurt(w, doorway.tune.damage, foe, DOORWAY.push);
      return;
    }
    // One that stays is a door as soon as it has come out of the floor.
    if (foe.mood === "rise" && own.stays && foe.t >= ACTS.rise.door) return moodOf(foe, "chase");
    const from = foe.heading;
    // It turns like something that has to be carried.
    const slowly = (): void => void (foe.heading = from + (own.stays ? 0 : clamp(turnTo(from, foe.heading), -DOORWAY.turns * dt, DOORWAY.turns * dt)));
    const came = foe.mood;
    plainMind(w, foe, dt, { ready: () => isBefore(w, foe, doorway.tune.near, DOORWAY.wide) });
    slowly();
    if (came !== "chase" || foe.mood !== "chase") return;
    own.ready = mayOpen(w, foe);
    if (own.ready && isNext(w, foe)) {
      if (backsUp(w, foe, dt)) return;
      own.backs = 0;
      begins(w, foe, "knock");
      return;
    }
    if (own.stays) {
      [foe.vx, foe.vz, foe.lost] = [0, 0, 0];
      if (flatGap(foe, foe.home) > 0.2) go(foe, headingTo(foe, foe.home), 0.5);
      return;
    }
    if (!sees(w, foe, hero)) return;
    const gap = gapTo(w, foe);
    const to = headingTo(foe, hero);
    foe.heading = from;
    face(foe, to, dt);
    slowly();
    // Whoever still has somebody to let in keeps its distance; the others come and shove. Neither walks where it does not look.
    const turned = Math.max(0, Math.cos(turnTo(foe.heading, to)));
    const calls = own.brings > 0 && (!own.waits || own.called);
    if (!calls) return go(foe, foe.heading, gap > doorway.tune.near * 0.8 ? turned : 0);
    foe.lost = 0;
    const [least, most] = [3.6, 7.5];
    const inward = gap > most ? 1 : gap < least ? -0.55 : 0;
    if (inward === 0 && foe.t > 1.4 && Math.abs(foe.pace.left) < 0.1) [foe.side, foe.t] = [foe.side === 1 ? -1 : 1, 0];
    go(foe, to, inward * turned, inward === 0 ? 0.35 * foe.side : 0);
  },
  doing(foe: Door) {
    const { mood, t, pace, own } = foe;
    if (own.stage !== null) return { act: ACT_OF[own.stage], t: own.stage === "sleep" ? null : own.s };
    if (mood === "held" || mood === "chase") return { act: own.stays ? "waits" : mood === "chase" && Math.hypot(pace.ahead, pace.left) > 0.2 ? "stalk" : "idle", t: null };
    return { act: mood === "lunge" ? "shove" : mood, t };
  },
};
