import { KINDS, TUNE } from "../arena/fight";
import { tuneOf } from "./bars";
import { FOES } from "./foes";
import { castRay } from "./ground";
import { alongPath, chance, flatGap, type Foe, headingTo, hurt, moodOf, near, pathAt, sees, STEP, tell, turnTo, type World } from "./world";

/** What nightmares have in common when they think: when they may attack, how they find him, how they turn, a whole plain mind. */

export const gapTo = (w: World, foe: Foe): number => flatGap(foe, w.hero) || 1e-3;

/** At most two attack up close and one from afar, and while a boss is there, one of each. Bosses always may. */
export function mayAttack(w: World, foe: Foe): boolean {
  const own = FOES[foe.who];
  if (own.boss) return true;
  const far = Boolean(own.tune.ranged);
  const attacking = w.foes.filter((other) => other !== foe && !FOES[other.who].boss && Boolean(FOES[other.who].tune.ranged) === far && (other.mood === "windup" || other.mood === "lunge")).length;
  return attacking < (far || w.foes.some((other) => FOES[other.who].boss) ? 1 : TUNE.attackers);
}

/** How many others that fight up close stand nearer to him. */
export const nearerThan = (w: World, foe: Foe): number => {
  const gap = gapTo(w, foe);
  return w.foes.filter((other) => other !== foe && other.mood !== "rise" && !FOES[other.who].tune.ranged && gapTo(w, other) < gap).length;
};

/** Turns it towards a heading, by a share that belongs to 1/60 s. */
export const face = (foe: Foe, to: number, dt: number, share = 0.2): void => void (foe.heading += turnTo(foe.heading, to) * (1 - (1 - share) ** (dt / STEP)));

/** Metres a small one looks ahead of its feet, and the turns it tries when something low stands there. */
const FEELS = { up: 0.4, ahead: 1.1, turns: [0.5, 1, 1.5, 2] } as const;

/** The heading that leads to him: straight, or around walls along the level's path, and around whatever low stands before its feet. */
export function wayTo(w: World, foe: Foe): number {
  const { tune, boss } = FOES[foe.who];
  const way = seenWay(w, foe);
  if (boss || tune.flies || gapTo(w, foe) < tune.radius + 1.4) return way;
  const range = tune.radius + FEELS.ahead;
  const free = (heading: number): boolean => castRay(w, [foe.x, foe.y + FEELS.up, foe.z], [Math.sin(heading), 0, Math.cos(heading)], range, { solid: true, floors: false }).what === null;
  // Its whole width has to pass, not only its middle.
  const passes = (heading: number): boolean => free(heading) && free(heading + 0.35) && free(heading - 0.35);
  if (passes(way)) return way;
  for (const turn of FEELS.turns) for (const side of [foe.side, -foe.side]) if (passes(way + turn * side)) {
    foe.side = side as 1 | -1;
    return way + turn * side;
  }
  return way;
}
function seenWay(w: World, foe: Foe): number {
  if (sees(w, foe, w.hero)) {
    foe.lost = 0;
    return headingTo(foe, w.hero);
  }
  const own = alongPath(w.level, foe);
  const on = pathAt(w.level, own + Math.sign(w.s - own || 1) * Math.min(3, Math.max(1, Math.abs(w.s - own))));
  return headingTo(foe, on);
}

/** Its speed over the ground, `inward` along a heading and `around` to the left of it, as shares of its own speed. */
export function go(foe: Foe, heading: number, inward: number, around = 0, speed = tuneOf(foe).speed): void {
  foe.vx = (Math.sin(heading) * inward + Math.cos(heading) * around) * speed;
  foe.vz = (Math.cos(heading) * inward - Math.sin(heading) * around) * speed;
}

export interface Plain {
  /** What else happens as the warning is over: a shot, or a leap of another kind. Without it the leap hurts whom it reaches. */
  strikes?(w: World, foe: Foe): void;
  /** Whether it may begin its warning now, besides being near enough and allowed. */
  ready?(w: World, foe: Foe): boolean;
}

/**
 * A whole plain mind, the arena's own: comes on, or keeps a ring around him while others attack; warns; leaps; rests.
 * A new nightmare begins from it for what it has in common with these, and does what is its own itself.
 */
export function plainMind(w: World, foe: Foe, dt: number, { strikes, ready }: Plain = {}): void {
  const { tune: own } = FOES[foe.who];
  const { hero } = w;
  const gap = gapTo(w, foe);
  const to = headingTo(foe, hero);
  [foe.vx, foe.vz] = [0, 0];
  switch (foe.mood) {
    case "rise":
      if (foe.t >= own.rise) moodOf(foe, "chase");
      break;
    case "chase": {
      const way = wayTo(w, foe);
      face(foe, way, dt);
      const free = mayAttack(w, foe);
      const level = Math.abs(hero.y - foe.y) < 1.6 || Boolean(own.flies) || Boolean(own.ranged);
      if (free && level && gap < own.near && (!own.ranged || foe.t > 0.8) && sees(w, foe, hero) && (ready?.(w, foe) ?? true)) {
        moodOf(foe, "windup");
        tell(w, "windup", foe);
        break;
      }
      const wait = Boolean(own.ranged) || !free || nearerThan(w, foe) >= TUNE.attackers;
      if (!wait || foe.lost > 0 || Math.abs(turnTo(way, to)) > 0.3) {
        go(foe, way, 1);
        break;
      }
      const inward = Math.max(-1, Math.min(1, (gap - own.ring) * 1.5));
      go(foe, to, inward, 0.55 * foe.side * (1 - Math.abs(inward) * 0.6));
      break;
    }
    case "windup":
      // It follows him until shortly before it leaps, so that a late dodge is worth more than an early one.
      if (foe.t < own.windup * 0.7) face(foe, to, dt, 0.25);
      if (foe.t < own.windup) break;
      moodOf(foe, "lunge");
      tell(w, "lunge", foe);
      strikes?.(w, foe);
      break;
    case "lunge":
      go(foe, foe.heading, 1, 0, own.lungeSpeed);
      if (!strikes && !foe.struck && gap < own.reach && Math.abs(hero.y - foe.y) < 1.4 && hurt(w, own.damage, foe)) foe.struck = true;
      // It stops short of him, so that nobody ends up inside him.
      if (own.stops && gap < own.stops) [foe.vx, foe.vz] = [0, 0];
      if (foe.t < own.lunge) break;
      foe.rests = own.rest;
      moodOf(foe, "rest");
      break;
    case "rest":
      if (foe.t >= foe.rests) moodOf(foe, "chase");
      break;
    case "flinch":
      if (foe.t >= own.flinch) moodOf(foe, "chase");
      break;
    case "stagger":
      if (foe.t >= own.stagger) moodOf(foe, "chase");
      break;
    case "held":
  }
}

/** Keeps what flies at a height above the floor it is over, or above him. */
export function hover(w: World, foe: Foe & { vy: number }, height: number, dt: number, over = w.hero.y): void {
  foe.vy = near(foe.vy, Math.max(-4, Math.min(4, (over + height - foe.y) * 3)), 0.08, dt);
}

/** One of a list, by chance, though never the one it was last time. */
export function another<T>(w: World, list: readonly T[], last: T | null): T {
  const rest = list.length > 1 ? list.filter((one) => one !== last) : list;
  return rest[Math.floor(chance(w) * rest.length)]!;
}
export { KINDS };
