import type { Doing } from "../arena/shape";
import { barOf, FORM, isBetween, kindOf, planOf, takeForm, tuneOf } from "./bars";
import { face, gapTo, go, wayTo } from "./minds";
import { type Blow, chance, type Foe, moodOf, type Spot, strikeUp, turnTo, type World } from "./world";

/**
 * What all bosses have in common: they come on, choose one of their attacks by distance, warn, strike, stand open for a
 * while, and grow angrier at every mark on their bar. A boss's own file says what each attack does.
 *
 * Some carry pieces that break on their own. A piece is shot like a weak spot; half of what it takes goes through to the
 * boss, and what is more than it could take is lost, so that no single shot carries on into the next phase. As one breaks,
 * the boss is dazed for a moment and has lost for good whatever that piece did for it. The level's own danger presses a
 * boss: a fixed cost, whatever he is armed with, and a moment in which its weak spot lies open.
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

/** Seconds for which a boss is dazed when a piece of it breaks, and when the level's own danger strikes it. */
export const DAZED = { breaks: 1.6, pressed: 2.2 } as const;

export interface Piece {
  health: number;
  /** The share of what it takes that the boss feels as well: half when left out. */
  gives?: number;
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
  /** What is left of each of its pieces; 0 when it is gone. */
  pieces: Record<string, number>;
  /** Seconds of a daze, which is shorter than faltering and costs it no armour; null while it is not dazed. */
  dazed: number | null;
  /** Which of its forms it has, and whether it is broken and between two of them. */
  form: number;
  between: boolean;
  /** Seconds for which it still only shows its new form. */
  shows: number;
}
export const bossOwn = (own: Record<string, unknown> = {}, pieces: Readonly<Record<string, Piece>> = {}): BossOwn => ({
  phase: 0, last: null, wait: 1.2, sore: 0, only: typeof own.only === "string" ? own.only : null,
  pieces: Object.fromEntries(Object.entries(pieces).map(([name, { health }]) => [name, health])), dazed: null, form: 0, between: false, shows: 0,
});
/** Whether a piece of it is still there. */
export const hasPiece = (foe: Foe<BossOwn>, name: string): boolean => (foe.own.pieces[name] ?? 0) > 0;
export const piecesLeft = (foe: Foe<BossOwn>): number => Object.values(foe.own.pieces).filter((left) => left > 0).length;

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
  /** One step of it while it is broken and between two forms, `foe.t` seconds after its bar was empty. */
  breaks?(w: World, foe: Foe<Own>, dt: number): void;
  /** What breaks off it, by name. Its `volumes` say where each piece is for as long as `hasPiece`. */
  pieces?: Readonly<Record<string, Piece>>;
  /** As a piece breaks, before it is dazed: what it loses with it. */
  snaps?(w: World, foe: Foe<Own>, piece: string): void;
}

/** Takes it out of whatever it does, for so many seconds; its weak spot has to lie open meanwhile. What it had only announced does not come. */
export function daze(w: World, foe: Foe<BossOwn>, seconds: number): void {
  if (isBetween(foe) || foe.mood === "stagger" || foe.mood === "rise" || foe.mood === "held") return;
  strikeUp(w, foe, null);
  moodOf(foe, "stagger");
  foe.own.dazed = seconds;
  w.zones = w.zones.filter(({ by, t, warn }) => by !== foe.id || t >= warn);
}
/** The level's own danger strikes a boss: always the same cost, and never the last blow, which is his. */
export function press(w: World, foe: Foe<BossOwn>, points: number, seconds: number = DAZED.pressed): void {
  if (foe.mood === "rise" || isBetween(foe) || w.won !== null) return;
  foe.health = Math.max(1, foe.health - points);
  daze(w, foe, seconds);
}
/** Breaks a piece, whoever did it. */
export function snap(w: World, foe: Foe<BossOwn>, piece: string, at?: Spot): void {
  if (!hasPiece(foe, piece)) return;
  const ball = at ?? kindOf(foe).volumes?.(foe, w).find((one) => one.piece === piece) ?? { x: foe.x, y: foe.y + tuneOf(foe).tall / 2, z: foe.z };
  foe.own.pieces[piece] = 0;
  w.events.push({ kind: "piece", who: foe.who, id: foe.id, piece, x: ball.x, y: ball.y, z: ball.z });
  planOf(foe).snaps?.(w, foe, piece);
  daze(w, foe, DAZED.breaks);
}

/** One step of a boss's mind, by the plan of the form it has. */
export function bossMind(w: World, foe: Foe<BossOwn>, dt: number): void {
  const [tune, plan] = [tuneOf(foe), planOf(foe)];
  const { own } = foe;
  [foe.vx, foe.vz] = [0, 0];
  if (foe.mood === "rise") {
    if (foe.t >= tune.rise) moodOf(foe, "chase");
    return;
  }
  if (own.between) {
    plan.breaks?.(w, foe, dt);
    if (foe.t >= FORM.alone && !w.level.beats.some(({ turns }) => turns)) takeForm(w, foe, foe, foe.beat);
    return;
  }
  if (own.shows > 0) {
    face(foe, wayTo(w, foe), dt, 0.1);
    if ((own.shows -= dt) <= 0) moodOf(foe, "chase");
    return;
  }
  if (foe.mood === "stagger") {
    if (foe.t < (own.dazed ?? tune.stagger)) return;
    moodOf(foe, "chase");
    own.dazed = null;
    own.wait = 0.6;
  }
  const { marks, health } = barOf(foe);
  const phase = marks.filter((mark) => foe.health <= mark * health).length;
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

/** What a blow costs it, and whether it falters or loses a piece. `stands`: it cannot falter now, and what its weak spot takes is kept until it can. */
export function bossTakes(w: World, foe: Foe<BossOwn>, blown: Blow, stands = false): number {
  const plan = planOf(foe);
  // The body first: a piece that breaks in the same blow must not lay the body bare for it.
  let cost = blown.points > 0 ? bodyTakes(w, foe, blown, plan.hide, stands ? Infinity : plan.falters) : 0;
  for (const [name, points] of Object.entries(blown.pieces ?? {})) {
    const left = foe.own.pieces[name] ?? 0;
    const taken = Math.min(left, points);
    cost += taken * (plan.pieces?.[name]?.gives ?? 0.5);
    if (taken <= 0) continue;
    if (taken >= left) snap(w, foe, name);
    else foe.own.pieces[name] = left - taken;
  }
  return cost;
}
function bodyTakes(w: World, foe: Foe<BossOwn>, { points, weak, by }: Blow, hide: number, falters: number): number {
  if (by !== "shot") return points;
  const down = foe.mood === "stagger" && foe.own.dazed === null;
  if (!weak) return points * (down ? 1 : hide);
  if (down) return points * 1.25;
  foe.own.sore += points;
  if (foe.own.sore >= falters && foe.health > points) {
    foe.own.sore = 0;
    foe.own.dazed = null;
    strikeUp(w, foe, null);
    moodOf(foe, "stagger");
  }
  return points;
}

/** Its act: `idle`, `walk`, `rise`, `stagger`, or one that is called like the attack; with two forms also `breaks` and `shows`. */
export function bossDoing(foe: Foe<BossOwn>): Doing {
  if (foe.own.between) return { act: "breaks", t: foe.t };
  if (foe.own.shows > 0) return { act: "shows", t: FORM.shows - foe.own.shows };
  if (foe.attack !== null) return { act: foe.attack, t: foe.at };
  // Dazed, it goes through the same movement in less time.
  if (foe.mood === "stagger" && foe.own.dazed) return { act: "stagger", t: Math.min(1, foe.t / foe.own.dazed) * tuneOf(foe).stagger };
  if (foe.mood === "rise" || foe.mood === "stagger") return { act: foe.mood, t: foe.t };
  return { act: Math.hypot(foe.pace.ahead, foe.pace.left) > 0.25 ? "walk" : "idle", t: null };
}
/** Seconds until what it does can first hurt. */
export function bossDanger(foe: Foe<BossOwn>): number | null {
  const attack = foe.attack === null ? undefined : planOf(foe).attacks[foe.attack];
  return attack && foe.at < attack.warn ? attack.warn - foe.at : null;
}
