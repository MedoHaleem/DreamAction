import { clamp, flatGap, near, type Pose, type Spot, turnTo, type World } from "../world";
import { inFrame, ISLAND, ROUND, SPINE, TERRACE, TERRACE_LONG, YARD, YARD_ENDS } from "./street-plan";
import { west } from "./street-west-plan";

/**
 * The white: bare canvas that comes on behind him and takes the street out of the world. Its front is so many metres along
 * the spine of the level; over the terrace it also closes in from both sides, and in the end around the round square.
 */
export interface White {
  /** Which line it follows; the town's when left out. */
  line?: Line;
  /** It has stopped somewhere behind him and takes nothing. */
  sleeps?: boolean;
  /** Metres along the spine. Everything behind is bare. */
  front: number;
  /** How fast it comes on just now. */
  speed: number;
  /** How far from the middle of the terrace it stands to both sides. */
  sides: number;
  /** How far from the middle of the round square. */
  ring: number;
  /** Ground on the round square that is painted anew, for so many seconds more. */
  islands: Island[];
  /** Seconds until it leaps, or null. */
  gathers: number | null;
  runs: boolean;
  /** Seconds he has now been in it. */
  inside: number;
}
export interface Island {
  x: number;
  z: number;
  /** Which bucket it came out of. */
  from: number;
  t: number;
  left: number;
}
/** How wide it is just now: it runs out quickly, and at its end the white eats it from its rim. */
export const wideOf = ({ t, left }: Island): number => ISLAND.r * clamp(t / ISLAND.spreads, 0, 1) * clamp(left / ISLAND.dries, 0, 1) ** 0.5;
/** Metres, metres a second and seconds. `behind` is how far off it is as a part begins, and `starts` how long it then waits. */
export const WHITE = { behind: 8.5, starts: 3, bite: 6, creeps: 1.2, follows: 3.4, hurries: 7, leaps: 4.5, runs: 4.4, gathers: 0.7, sides: [7, 4], ring: [12.2, 9] } as const;

/** Through the town it follows the street; behind the houses it comes on through the lane and the court, and stops at the rim of the dyers' yard. */
const LINES = {
  town: SPINE,
  west: [west(5.5, -16), west(5.5, 0), west(6, 19), west(6.5, 27), west(4, 36), west(4, 46)],
} satisfies Record<string, readonly Spot[]>;
export type Line = keyof typeof LINES;
interface Leg {
  from: Spot;
  s: number;
  long: number;
  turn: number;
}
const legsOf = (line: readonly Spot[]): Leg[] => line.slice(1).reduce<Leg[]>((list, to, i) => {
  const from = line[i]!;
  const last = list.at(-1);
  return [...list, { from, s: last ? last.s + last.long : 0, long: flatGap(from, to), turn: Math.atan2(to.x - from.x, to.z - from.z) }];
}, []);
const LEGS: Readonly<Record<Line, readonly Leg[]>> = { town: legsOf(LINES.town), west: legsOf(LINES.west) };
/** Metres along the spine of the place on it that is nearest. */
export function alongSpine(at: { x: number; z: number }, line: Line = "town"): number {
  let [best, least] = [0, Infinity];
  for (const { from, s, long, turn } of LEGS[line]) {
    const { side, forth } = inFrame({ x: from.x, z: from.z, turn }, at);
    const k = clamp(forth, 0, long);
    const far = Math.hypot(side, forth - k);
    if (far < least) [best, least] = [s + k, far];
  }
  return best;
}
const legAt = (s: number, line: Line): Leg => LEGS[line].find((leg) => s <= leg.s + leg.long) ?? LEGS[line].at(-1)!;
/** A place on the spine. It turns through a corner over six metres, and so does the front of the white. */
export function onSpine(s: number, line: Line = "town"): Pose {
  const { from, s: start, turn } = legAt(s, line);
  const forth = s - start;
  const before = legAt(s - 3, line).turn;
  const bend = LEGS[line].find((leg) => Math.abs(leg.s - s) < 3 && leg.s > 0);
  const turned = bend ? before + turnTo(before, legAt(s + 3, line).turn) * clamp((s + 3 - bend.s) / 6, 0, 1) : turn;
  return { x: from.x + Math.sin(turn) * forth, y: 0, z: from.z + Math.cos(turn) * forth, turn: turned };
}

/** Metres by which a place lies outside the white; below 0 it lies in it. */
export function clearOf(white: White, at: { x: number; z: number }): number {
  const { front, sides, ring, islands, line = "town" } = white;
  if (white.sleeps) return Infinity;
  const s = alongSpine(at, line);
  // Far from its front the spine alone tells; near it, it is a straight line across the street, as it is drawn.
  const behind = Math.abs(s - front) > 9 ? s - front : inFrame(onSpine(front, line), at).forth;
  if (line !== "town") return behind;
  const { side, forth } = inFrame(TERRACE, at);
  const beside = sides < WHITE.sides[0] && forth > 0 && forth < TERRACE_LONG && inFrame(YARD, at).forth > YARD_ENDS ? sides - Math.abs(side) : Infinity;
  const around = forth >= TERRACE_LONG && flatGap(at, ROUND) < ROUND.r + 1 ? Math.max(ring - flatGap(at, ROUND), ...islands.map((one) => wideOf(one) - flatGap(at, one))) : Infinity;
  return Math.min(behind, beside, around);
}

/** One step of it. `far` is how far it may come at all, `waits` whether a fight holds it. */
export function moveWhite(w: World, white: White, dt: number, { far, waits, runTo }: { far: number; waits: boolean; runTo: number }): void {
  if (white.sleeps) return;
  const s = alongSpine(w.hero, white.line);
  const say = (what: string, { x, y, z }: Spot): void => void w.events.push({ kind: "own", what, x, y, z });
  if (white.gathers !== null && (white.gathers -= dt) <= 0) {
    white.gathers = null;
    white.runs = true;
    white.front = Math.max(white.front, s - WHITE.leaps);
    say("white-leaps", onSpine(white.front, white.line));
  }
  if (white.runs && (s > runTo || w.hero.leap)) white.runs = false;
  const gap = s - white.front;
  const wish = white.runs ? WHITE.runs : waits || white.gathers !== null ? 0 : gap > 20 ? WHITE.hurries : gap > 11 ? WHITE.follows : WHITE.creeps;
  white.speed = near(white.speed, wish, 0.15, dt);
  white.front = Math.max(white.front, Math.min(far, white.front + white.speed * dt));
}

/** Drains him while he stands in it. It is no blow: nothing makes him safe from it. */
export function bite(w: World, white: White, dt: number): void {
  const { hero } = w;
  if (w.won !== null || clearOf(white, hero) > 0) {
    white.inside = 0;
    return;
  }
  const lost = Math.min(hero.health, WHITE.bite * dt);
  hero.health -= lost;
  w.lostHealth += lost;
  if (Math.floor(white.inside) !== Math.floor(white.inside + dt) || white.inside === 0) w.events.push({ kind: "own", what: "white-bites", x: hero.x, y: hero.y, z: hero.z });
  white.inside += dt;
}
