import type { NeighbourId } from "../../../game/campaign/nights";
import { CAST } from "./layout";
import { ease } from "./motion";
import { smoothstep } from "./sdf";

/**
 * Where people's names stand on the screen, in CSS pixels. A name stays over its owner and only
 * climbs, or steps aside where there is no room to climb, to keep the banisher's hat and the
 * other names clear. Every place follows smoothly from where things are, so nothing flickers at
 * a boundary; whatever has to be decided is decided with a margin and then eased.
 * The small name of somebody at rest never moves: it shows only while its place is free.
 */

/** The point over somebody's head on which their name stands; whatever is behind the camera is not `ahead`. */
export interface Seen {
  x: number;
  y: number;
  ahead: boolean;
  /** Set for somebody at rest, whose name is small: how many metres off they are, or Infinity behind a wall. */
  rests?: number;
}
/** The banisher's head, hat included: its middle, half its width and its top. */
export interface Head {
  x: number;
  half: number;
  top: number;
}
export interface Mark {
  /** Middle and top of the name. */
  x: number;
  y: number;
  /** At which edge of the screen an arrow points to somebody out of view. */
  edge: "" | "left" | "right";
  /** 0..1, how far the name has come out. */
  there: number;
}

/** Half the width of a name with its paint, its height with the star, and what it leaves to the bar above. */
export interface MarkSize {
  half: number;
  high: number;
  top: number;
}
/** By how much a name in two words is wider to each side. */
export const extraOf = (who?: NeighbourId): number => (who === "umm_karim" ? 18 : 0);
/** On a low screen `street.css` puts the distance beside the name, so that two names fit over the hat. */
export const markSize = ({ h }: { h: number }, who?: NeighbourId): MarkSize => (h <= 480 ? { half: 62 + extraOf(who), high: 44, top: 58 } : { half: 52 + extraOf(who), high: 70, top: 66 });
/** The name of somebody at rest: a small star and no distance. */
export const smallSize = ({ h }: { h: number }): MarkSize => ({ half: 46, high: 36, top: h <= 480 ? 58 : 66 });
/** Pixels between a name and what it keeps clear of, and those over which it climbs. */
const AIR = 8;
const CLIMB = 48;
/** What a name keeps from the sides of the screen and from the hint below. */
export const EDGE = { side: 56, bottom: 90 } as const;
/** Seconds in which half of a decision is carried out. */
const HALF_TIME = 0.08;
/** The same for a name that fades in. */
const BACK = 0.12;
/** By this much of a decision the others have made room for a name, and it comes out. */
const ROOM_MADE = 0.9;
/** How near somebody at rest has to be for their name to show, in metres, and how much further they may then go. */
export const REST_RANGE = 14;
const REST_SPARE = 1.5;
/** Pixels of free space around a small name: what it wants before it comes out, and over how many it fades as they are taken. */
const SMALL_AIR = { out: 40, fades: 24 } as const;
/** Seconds for which it has to have had that space, and to have it still if things go on as they do. */
const [FREE_FOR, FREE_TILL] = [0.3, 0.6];

const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const within = (low: number, high: number, v: number): number => Math.max(low, Math.min(high, v));
/** How far something reaches to the side of its middle for a name of this size, and where a name over it begins. */
const needed = (thing: Head, size: MarkSize): number => thing.half + size.half + AIR;
const above = (thing: Head, size: MarkSize): number => thing.top - AIR - size.high;
/** How far a name has to climb over something, 0..1: all the way before the two could touch. */
const climb = (x: number, thing: Head, size: MarkSize): number =>
  1 - smoothstep(needed(thing, size), needed(thing, size) + CLIMB, Math.abs(x - thing.x));

/** One name and the hat it keeps clear of. */
interface Way {
  /** There is no room above, so the name goes round; `round` is how far it has. */
  blocked: boolean;
  round: number;
  /** To which side, -1 or 1, and how far it has changed to that. */
  side: number;
  shift: number;
}

/** `spare` is the height that something else wants between the name and the bar above. */
function clearOf(hat: Head, at: Mark, size: MarkSize, weight: number, spare: number, way: Way, dt: number): Mark {
  const room = above(hat, size);
  const aside = at.x - hat.x;
  way.blocked = room - spare < size.top + (way.blocked ? 12 : 0);
  if (Math.abs(aside) > 30 || way.side === 0) way.side = aside < 0 ? -1 : 1;
  way.round = ease(way.round, way.blocked ? 1 : 0, HALF_TIME, dt);
  way.shift = ease(way.shift, way.side, HALF_TIME, dt);
  const push = mix(-Math.max(0, needed(hat, size) + aside), Math.max(0, needed(hat, size) - aside), (way.shift + 1) / 2);
  return {
    ...at, x: at.x + push * way.round * weight,
    y: mix(at.y, Math.min(at.y, Math.max(size.top, room)), climb(at.x, hat, size) * weight * (1 - way.round)),
  };
}

type Screen = { w: number; h: number };
type Box = Pick<Mark, "x" | "y"> & Pick<MarkSize, "half" | "high">;

/** Free pixels between two things on the screen; below 0 they touch. */
const between = (a: Box, b: Box): number => Math.max(Math.abs(a.x - b.x) - a.half - b.half, a.y - b.y - b.high, b.y - a.y - a.high);

/** What is remembered of one name from picture to picture. */
interface Name {
  readonly id: NeighbourId;
  readonly way: Way;
  edge: Mark["edge"];
  /** Where it would stand by itself, or last did; null before it was ever seen. */
  own: Mark | null;
  /** How far it has been decided that it is there, 0..1. */
  there: number;
  /** How much of it can be seen, 0..1. */
  shown: number;
  /** Where it stands now, and the height that the names piled on it want. */
  at: Mark;
  pile: number;
  /** For a small name: whether its owner is in range, for how many seconds there has been space for it, how much there was, and whether it is to be seen. */
  near: boolean;
  free: number;
  room: number;
  out: boolean;
}

export type PlaceMarks = (
  dt: number, screen: Screen, head: Head | null, seen: Partial<Record<NeighbourId, Seen | null>>,
) => Partial<Record<NeighbourId, Mark>>;

/** Call it once a frame; whoever is missing in `seen` has no name now, and `head` is null while the banisher is not in the picture. */
export function createMarks(): PlaceMarks {
  // Names that meet are piled in this order, from below. A fixed one never changes back and forth.
  const names = CAST.filter((who) => who !== "banisher").map((id): Name => ({
    id, way: { blocked: false, round: 0, side: 0, shift: 0 }, edge: "", own: null, there: 0, shown: 0, at: { x: 0, y: 0, edge: "", there: 0 }, pile: 0, near: false, free: 0, room: 0, out: false,
  }));
  /** What was there last, and how much of it still counts. */
  let hat: Head | null = null;
  let hatThere = 0;
  let fresh = true;

  /** The first and the last place across the screen where a name is whole. */
  const sides = ({ id }: Name, w: number): [number, number] => [EDGE.side + extraOf(id), w - EDGE.side - extraOf(id)];

  /** Over its owner, or at the edge of the screen on their side. */
  const natural = (name: Name, { x, y, ahead }: Seen, { w, h }: Screen, { top, high }: MarkSize): Mark => {
    const [left, right] = sides(name, w);
    const height = within(top, h - EDGE.bottom, y - high);
    if (!ahead) {
      // Straight behind him either side is as good, so the arrow stays where it is.
      if (!name.edge || Math.abs(x - w / 2) > w * 0.12) name.edge = x < w / 2 ? "left" : "right";
      return { x: name.edge === "left" ? left : right, y: h / 2, edge: name.edge, there: 1 };
    }
    const over = Math.max(left - x, x - right);
    if (over > 0) name.edge = x < w / 2 ? "left" : "right";
    else if (over < -12) name.edge = "";
    // Far outside, the height in the picture says nothing any more.
    return { x: within(left, right, x), y: mix(height, h / 2, smoothstep(0, w / 2, over)), edge: name.edge, there: 1 };
  };

  /** A name gives way at once and comes back in its own time, or it would blink at whatever passes close by. */
  const show = (name: Name, share: number, dt: number): void => {
    name.shown = share < name.shown ? share : ease(name.shown, share, BACK, dt);
    if (name.shown > 0.97) name.shown = 1;
    name.at.there = name.shown;
  };

  /** Piles up the big names that stand at one place, clear of the hat. */
  const pileUp = (all: readonly Name[], screen: Screen, dt: number): void => {
    const sizes = all.map(({ id }) => markSize(screen, id));
    const step = sizes[0]!.high + AIR;
    const over = (x: number, i: number, k: number): number => climb(x, { x: all[k]!.at.x, half: sizes[k]!.half, top: all[k]!.at.y }, sizes[i]!) * Math.min(1, all[k]!.there / ROOM_MADE);
    /** The height that the names over this one want, themselves piled up, if it stands at `x`. */
    const pileOn = (x: number, i: number): number => all.reduce((most, other, k) => (k > i ? Math.max(most, over(x, i, k) * (step + other.pile)) : most), 0);
    // The topmost goes past the hat first, for the ones below have to leave room for it.
    for (let i = all.length - 1; i >= 0; i--) {
      const name = all[i]!;
      name.pile = pileOn(name.own!.x, i);
      name.at = hat ? clearOf(hat, name.own!, sizes[i]!, hatThere, name.pile, name.way, dt) : { ...name.own! };
      name.at.x = within(...sides(name, screen.w), name.at.x);
    }
    for (let i = all.length - 1; i >= 0; i--) all[i]!.pile = pileOn(all[i]!.at.x, i);
    for (const [i, { at, pile }] of all.entries()) {
      for (let k = 0; k < i; k++) at.y = mix(at.y, Math.min(at.y, all[k]!.at.y - step), over(at.x, i, k));
      // Under the bar at the top there is no room for a whole pile, so all of it goes down instead.
      at.y = Math.max(at.y, sizes[i]!.top + pile);
    }
  };

  /** Shows a small name over its owner while nothing else is there. */
  const showSmall = (name: Name, { x, y: over, ahead, rests = 0 }: Seen, screen: Screen, big: readonly Box[], quiet: readonly Name[], dt: number): void => {
    const size = smallSize(screen);
    const y = over - size.high;
    name.near = rests < REST_RANGE + (name.near ? REST_SPARE : 0);
    name.at = { x, y, edge: "", there: 0 };
    const box = { ...name.at, ...size };
    // Of two small names that come together, the later one in the list goes; one that is not out yet waits for all.
    const small = quiet.filter((other) => other !== name && other.there > 0 && (!name.out || names.indexOf(other) < names.indexOf(name))).map(({ at }) => ({ ...at, ...size }));
    const room = Math.min(
      x - size.half, screen.w - size.half - x, y - size.top, screen.h - EDGE.bottom - size.high - y, ...[...big, ...small].map((other) => between(box, other)),
    );
    const later = room - (Math.max(0, name.room - room) / Math.max(dt, 0.001)) * FREE_TILL;
    name.room = room;
    name.free = name.near && ahead && (name.out ? room > 0 : later > SMALL_AIR.out) ? name.free + dt : 0;
    name.out = name.free > (name.out ? 0 : FREE_FOR);
    name.there = ease(name.there, name.out ? 1 : 0, HALF_TIME, dt);
    if (name.there < 0.03) name.there = 0;
    show(name, ahead ? name.there * within(0, 1, room / SMALL_AIR.fades) : 0, dt);
  };

  return (dt, screen, head, seen) => {
    const marks: Partial<Record<NeighbourId, Mark>> = {};
    if (names.every(({ id }) => !seen[id])) {
      fresh = true;
      return marks;
    }
    // The first picture has nothing to ease from.
    const step = fresh ? 9 : dt;
    if (head) hat = head;
    hatThere = ease(hatThere, head ? 1 : 0, HALF_TIME, step);
    const size = markSize(screen);
    const big: Name[] = [];
    const small: Name[] = [];
    const alone = names.filter(({ id }) => seen[id] && seen[id].rests === undefined).length === 1;
    for (const name of names) {
      const at = seen[name.id];
      if (at?.rests !== undefined) {
        small.push(name);
        continue;
      }
      name.out = name.near = false;
      name.free = 0;
      const own = at ? natural(name, at, screen, size) : null;
      if (fresh) [name.own, name.there] = [null, 0];
      if (!at) name.shown = 0;
      // An arrow that changes sides goes out here before it comes out there, so that the others can close up and make room.
      const here = own && (alone || !own.edge || !name.own?.edge || own.edge === name.own.edge || name.there === 0);
      if (here) name.own = own;
      name.there = ease(name.there, here ? 1 : 0, HALF_TIME, step);
      if (name.there > 0.97) name.there = 1;
      else if (name.there < 0.03) name.there = 0;
      if (name.there > 0 && name.own) big.push(name);
    }
    fresh = false;
    if (big.length) pileUp(big, screen, step);
    const taken: Box[] = big.map(({ id, at }) => ({ ...at, ...markSize(screen, id) }));
    const hero: Box | null = head && { x: head.x, half: head.half, y: head.top, high: screen.h };
    // A camera that is pushed up to his back brings the hat faster than any name gets away.
    for (const [i, name] of big.entries()) show(name, seen[name.id] && !(hero && between(taken[i]!, hero) < 0) ? Math.max(0, name.there - ROOM_MADE) / (1 - ROOM_MADE) : 0, step);
    if (hero) taken.push(hero);
    for (const name of small) showSmall(name, seen[name.id]!, screen, taken, small, step);
    for (const { id, at } of [...big, ...small]) if (at.there > 0.02) marks[id] = at;
    return marks;
  };
}
