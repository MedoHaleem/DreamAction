import { KINDS } from "../arena/kinds";
import { assignReactionJitter, attackBudgets, BOLDER, coordinatorMayAttack, depthOf, emitBark, shouldCommitWait, slotHeading } from "./ai";
import { kindOf, tuneOf } from "./bars";
import { contextSteer, hasLowCover, lodInterval, navWayTo } from "./nav";
import { alongPath, chance, clamp, dangerOf, flatGap, type Foe, headingTo, hurt, isClear, moodOf, near, pathAt, sees, type Spot, STEP, tell, turnTo, type World } from "./world";

/** What nightmares have in common when they think: when they may attack, how they find him, how they turn, a whole plain mind. */

export const gapTo = (w: World, foe: Foe): number => flatGap(foe, w.hero) || 1e-3;

export { BOLDER, depthOf };
/** How many may attack at once, up close and from afar: capped by the AI coordinator. While a boss is there, one of each. */
export function attackersOf(w: World): { near: number; far: number } {
  return attackBudgets(w);
}

/** Whether one more may attack now. Bosses always may. */
export function mayAttack(w: World, foe: Foe): boolean {
  return coordinatorMayAttack(w, foe);
}

/** How many others that fight up close stand nearer to him. */
export const nearerThan = (w: World, foe: Foe): number => {
  const gap = gapTo(w, foe);
  return w.foes.filter((other) => other !== foe && other.mood !== "rise" && !kindOf(other).tune.ranged && gapTo(w, other) < gap).length;
};

/** Turns it towards a heading, by a share that belongs to 1/60 s. */
export const face = (foe: Foe, to: number, dt: number, share = 0.2): void => void (foe.heading += turnTo(foe.heading, to) * (1 - (1 - share) ** (dt / STEP)));

/** The heading that leads to him: straight, or around walls and low cover via navgraph + context steering. */
export function wayTo(w: World, foe: Foe): number {
  const { tune, boss } = kindOf(foe);
  const canSee = sees(w, foe, w.hero);
  const target: Spot =
    !canSee && foe.sense?.alert === "search" && foe.sense.lastSeen && flatGap(foe, foe.sense.lastSeen) > 1.2
      ? foe.sense.lastSeen
      : w.hero;
  if (boss || tune.flies || gapTo(w, foe) < tune.radius + 1.4) return seenWay(w, foe, target);

  const lod = lodInterval(w, foe);
  if (lod > 1 && foe.steer?.heading !== undefined && foe.lost === 0 && (Math.round(w.time / STEP) + foe.id) % lod !== 0) {
    return foe.steer.heading;
  }

  const lowCover = canSee && gapTo(w, foe) < 14 && hasLowCover(w, foe, w.hero);
  if (canSee && (!lowCover || Math.hypot(foe.pace.ahead, foe.pace.left) >= 0.4)) foe.lost = 0;

  let goal: number;
  if (lowCover || (!canSee && (foe.lost > 1.2 || foe.sense?.alert === "search"))) {
    let navGoal = navWayTo(w, foe, target);
    if (navGoal !== null && Math.abs(turnTo(foe.heading, navGoal)) > 1.5) {
      const away = navGoal + Math.PI;
      const probe: Foe = { ...foe, x: foe.x + Math.sin(away) * 1.4, z: foe.z + Math.cos(away) * 1.4 };
      if (isClear(w, [foe.x, foe.y + 0.55, foe.z], [probe.x, probe.y + 0.55, probe.z])) {
        const aheadGoal = navWayTo(w, probe, target);
        if (aheadGoal !== null && Math.abs(turnTo(navGoal, aheadGoal)) > 1.6) navGoal = aheadGoal;
      }
    }
    goal = navGoal ?? seenWay(w, foe, target);
  } else if (!canSee) {
    goal = seenWay(w, foe, target);
  } else {
    goal = headingTo(foe, w.hero);
  }

  return contextSteer(w, foe, goal, { ranged: Boolean(tune.ranged) });
}
function seenWay(w: World, foe: Foe, target: Spot = w.hero): number {
  if (sees(w, foe, w.hero)) {
    foe.lost = 0;
    return headingTo(foe, w.hero);
  }
  if (
    target !== w.hero &&
    flatGap(foe, target) > 1.2 &&
    foe.sense &&
    foe.sense.searchTime < 4 &&
    Math.abs(target.y - foe.y) < 1.5 &&
    isClear(w, [foe.x, foe.y + 0.55, foe.z], [target.x, target.y + 0.55, target.z])
  ) {
    return headingTo(foe, target);
  }
  // Near where he is along the way: a way that comes back to a place passes it twice.
  const own = alongPath(w.level, foe, w.s, 40);
  const on = pathAt(w.level, own + Math.sign(w.s - own || 1) * Math.min(3, Math.max(1, Math.abs(w.s - own))));
  return headingTo(foe, on);
}

/** Whether its speed over the ground reads as moving rather than standing still. */
export const isMoving = ({ pace }: Pick<Foe, "pace">): boolean => Math.hypot(pace.ahead, pace.left) > 0.25;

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
  const { tune: own } = kindOf(foe);
  const { hero } = w;
  const gap = gapTo(w, foe);
  const to = headingTo(foe, hero);
  [foe.vx, foe.vz] = [0, 0];
  switch (foe.mood) {
    case "rise":
      if (foe.t >= own.rise) {
        assignReactionJitter(w, foe);
        moodOf(foe, "chase", "rise-done", w);
      }
      break;
    case "chase": {
      if (foe.react && foe.react > 0) {
        foe.react = Math.max(0, foe.react - dt);
        if (gap >= 3.5) {
          face(foe, to, dt, 0.2);
          break;
        }
      }
      const seen = sees(w, foe, hero);
      if (seen && foe.lost > 0 && Math.hypot(foe.pace.ahead, foe.pace.left) >= 0.4) foe.lost = 0;
      const free = mayAttack(w, foe);
      const level = Math.abs(hero.y - foe.y) < 1.6 || Boolean(own.flies) || Boolean(own.ranged);
      if (free && level && gap < own.near && (!own.ranged || foe.t > 0.8) && seen && (ready?.(w, foe) ?? true)) {
        face(foe, to, dt);
        moodOf(foe, "windup", "attack", w);
        tell(w, "windup", foe);
        break;
      }
      const wait = shouldCommitWait(foe, Boolean(own.ranged) || !free || nearerThan(w, foe) >= attackersOf(w).near, dt);
      if (wait && seen && foe.lost === 0 && !(gap < 14 && !own.flies && hasLowCover(w, foe, hero))) {
        face(foe, to, dt);
        const inward = clamp((gap - own.ring) * 1.5, -1, 1);
        if (own.flies) {
          go(foe, to, inward, 0.55 * foe.side * (1 - Math.abs(inward) * 0.6));
          break;
        }
        const { heading: flankTo } = slotHeading(w, foe);
        const goalHeading = gap < own.ring * 0.7 ? turnTo(0, to + Math.PI) : flankTo;
        const steered = contextSteer(w, foe, goalHeading, { ranged: Boolean(own.ranged), waitHeading: flankTo });
        if (Math.abs(turnTo(foe.heading, flankTo)) > 0.7) emitBark(w, foe, "flank");
        go(foe, steered, Math.abs(inward) < 0.25 ? 0.8 : Math.max(0.8, Math.abs(inward)));
        break;
      }
      const way = wayTo(w, foe);
      face(foe, way, dt);
      go(foe, way, 1);
      break;
    }
    case "windup":
      // It follows him until shortly before it leaps, so that a late dodge is worth more than an early one.
      if (foe.t < own.windup * 0.7) face(foe, to, dt, 0.25);
      if (foe.t < own.windup) break;
      moodOf(foe, "lunge", "strike", w);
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
      moodOf(foe, "rest", "recover", w);
      break;
    case "rest":
      if (foe.t >= foe.rests) moodOf(foe, "chase", "rest-done", w);
      break;
    case "flinch":
      if (foe.t >= own.flinch) moodOf(foe, "chase", "flinch-done", w);
      break;
    case "stagger":
      if (foe.t >= own.stagger) moodOf(foe, "chase", "stagger-done", w);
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
export { dangerOf, KINDS };
