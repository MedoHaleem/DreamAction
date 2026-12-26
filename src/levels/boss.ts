import type { Doing } from "../arena/shape";
import { FOES } from "./foes";
import { face, gapTo, go, wayTo } from "./minds";
import { type Blow, chance, type Foe, moodOf, strikeUp, turnTo, type World } from "./world";

/**
 * What all bosses have in common: they come on, choose one of their attacks by distance, warn, strike, stand open for a
 * while, and grow angrier at every mark on their bar. A boss's own file says what each attack does.
 */

export interface Attack<Own extends BossOwn = BossOwn> {
  /** The whole of it: the warning, the blow and the time afterwards in which it stands open. */
  seconds: number;
  /** Seconds until it can first hurt. At least 0.7, or nobody could answer to it. */
  warn: number;
  /** Metres between it and him at which it may be chosen. */
  near?: number;
  far?: number;
  /** From which phase on: 0, the first, when left out. */
  from?: number;
  /** How often it is chosen, 1 when left out. */
  weight?: number;
  /** More that has to be so. */
  may?(w: World, foe: Foe<Own>): boolean;
  /** One step of it, `at` seconds after it began: moves it (`foe.vx`, `foe.vz`, `foe.heading`), hurts, throws, lays zones. Ask `passes(at - dt, dt, second)` for a moment. */
  step(w: World, foe: Foe<Own>, at: number, dt: number): void;
}

export interface BossOwn {
  phase: number;
  last: string | null;
  /** Seconds until it may attack again. */
  wait: number;
  /** Points its weak spot has taken since it last faltered. */
  sore: number;
  /** For trials: the one attack it may use. */
  only: string | null;
}
export const bossOwn = (own: Record<string, unknown> = {}): BossOwn => ({ phase: 0, last: null, wait: 1.2, sore: 0, only: typeof own.only === "string" ? own.only : null });

export interface BossPlan<Own extends BossOwn = BossOwn> {
  attacks: Readonly<Record<string, Attack<Own>>>;
  /** Metres it likes to keep to him. */
  keeps: number;
  /** Seconds between two attacks, for each phase. */
  pause: readonly number[];
  /** Points on its weak spot after which it falters; for `tune.stagger` seconds it then stands open, and Embrace can hold it. */
  falters: number;
  /** What a shot beside the weak spot is worth, 0..1. */
  hide: number;
  /** How fast it turns: the share of the gap in 1/60 s. */
  turns?: number;
  /** As it reaches a mark. */
  changes?(w: World, foe: Foe<Own>): void;
}

/** One step of a boss's mind. */
export function bossMind<Own extends BossOwn>(w: World, foe: Foe<Own>, dt: number, plan: BossPlan<Own>): void {
  const { tune, boss } = FOES[foe.who];
  const { own } = foe;
  [foe.vx, foe.vz] = [0, 0];
  if (foe.mood === "rise") {
    if (foe.t >= tune.rise) moodOf(foe, "chase");
    return;
  }
  if (foe.mood === "stagger") {
    if (foe.t < tune.stagger) return;
    moodOf(foe, "chase");
    own.wait = 0.6;
  }
  const phase = boss!.marks.filter((mark) => foe.health <= mark * tune.health).length;
  if (phase > own.phase && foe.attack === null) {
    own.phase = phase;
    plan.changes?.(w, foe);
  }
  if (foe.attack !== null) {
    const attack = plan.attacks[foe.attack]!;
    attack.step(w, foe, foe.at, dt);
    if (foe.attack === null || foe.at < attack.seconds) return;
    strikeUp(w, foe, null);
    moodOf(foe, "chase");
    own.wait = plan.pause[Math.min(own.phase, plan.pause.length - 1)]!;
    return;
  }
  const gap = gapTo(w, foe);
  const way = wayTo(w, foe);
  face(foe, way, dt, plan.turns ?? 0.06);
  own.wait -= dt;
  if (own.wait <= 0 && w.won === null && !w.over) {
    const may = Object.entries(plan.attacks).filter(([name, { near = 0, far = 99, from = 0, may: ask }]) =>
      own.only ? name === own.only : name !== own.last && gap >= near && gap <= far && own.phase >= from && (ask?.(w, foe) ?? true));
    let pick = chance(w) * may.reduce((sum, [, { weight = 1 }]) => sum + weight, 0);
    const chosen = may.find(([, { weight = 1 }]) => (pick -= weight) <= 0) ?? may[0];
    if (chosen) {
      own.last = chosen[0];
      strikeUp(w, foe, chosen[0]);
      return;
    }
  }
  if (tune.rooted) return;
  const inward = Math.max(-0.7, Math.min(1, (gap - plan.keeps) * 0.8));
  if (Math.abs(inward) > 0.15 && Math.abs(turnTo(foe.heading, way)) < 1) go(foe, way, inward);
}

/** What a blow costs it, and whether it falters. */
export function bossTakes<Own extends BossOwn>(w: World, foe: Foe<Own>, { points, weak, by }: Blow, plan: BossPlan<Own>): number {
  if (by !== "shot") return points;
  const down = foe.mood === "stagger";
  if (!weak) return points * (down ? 1 : plan.hide);
  if (down) return points * 1.25;
  foe.own.sore += points;
  if (foe.own.sore >= plan.falters && foe.health > points) {
    foe.own.sore = 0;
    strikeUp(w, foe, null);
    moodOf(foe, "stagger");
  }
  return points;
}

/** Its act: `idle`, `walk`, `rise`, `stagger`, or one that is called like the attack. */
export function bossDoing(foe: Foe<BossOwn>): Doing {
  if (foe.attack !== null) return { act: foe.attack, t: foe.at };
  if (foe.mood === "rise" || foe.mood === "stagger") return { act: foe.mood, t: foe.t };
  return { act: Math.hypot(foe.pace.ahead, foe.pace.left) > 0.25 ? "walk" : "idle", t: null };
}
export function bossDanger<Own extends BossOwn>(foe: Foe<Own>, plan: BossPlan<Own>): number | null {
  const attack = foe.attack === null ? undefined : plan.attacks[foe.attack];
  return attack && foe.at < attack.warn ? attack.warn - foe.at : null;
}
