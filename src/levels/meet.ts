import type { Doing } from "../arena/shape";
import { weaponStats } from "../arena/weapons";
import { kindOf } from "./bars";
import { footing } from "./ground";
import { fell } from "./blows";
import { bring, moveFoe } from "./play";
import { type Foe, type Level, moodOf, type Spot, STAND, STEP, type Orders, type World } from "./world";

/**
 * How he meets the boss of a level: a scene of some seconds that begins with the boss's beat, takes the controls from him,
 * and gives them back when the fight begins. Here is only what the rules know of it: when it cuts, where the two of them
 * stand and which act the boss plays. Its pictures are in `scripts/levels/meets/<level>.ts`.
 */
export interface Meeting {
  /** The beat that brings the boss, and only him. */
  beat: string;
  /** All seconds below count from its beginning, and it is over after `lasts`. */
  lasts: number;
  /** On this cut, while nobody sees it, he is set where the fight begins. */
  stages: number;
  hero: Spot & { heading: number };
  /** When the boss is there. Until then only the picture may show something of him. */
  rises: number;
  /** For whoever fell to him and tries again, it begins here: on a cut, at `stages` or later. */
  again: number;
  /** Told to the picture as `{ kind: "own", what: "meet-<what>" }`, at the place of the boss. */
  cues?: readonly { at: number; what: string }[];
  /** The boss's act at that second. Without it he plays his `rise` from `rises` on, and then stands. */
  doing?(t: number, w: World): Doing;
  /** Where he is at that second. Without it, and as soon as the fight begins, where his arrival says. */
  place?(t: number, w: World): Spot & { heading: number };
  /** What the level has to set right as it begins or is over: also after a skip. */
  begins?(w: World): void;
  ends?(w: World): void;
}
export interface MeetState {
  plan: Meeting;
  t: number;
  staged: boolean;
  risen: boolean;
  /** How many cues have been told. */
  told: number;
  skips: boolean;
}

/** Seconds before which it cannot be skipped: whoever was just shooting would never see it. */
const LEAST = 0.6;
/** How long the boss waits before his first attack. */
const BREATH = 1.4;

/** The scene that begins with a beat, if one does. */
export const sceneOf = ({ meeting, second }: Pick<Level, "meeting" | "second">, beat: string): Meeting | undefined => [meeting, second].find((one) => one?.beat === beat);
export const isMeeting = (w: World, beat: string): boolean => w.meet?.plan.beat === beat;
/** What anybody does now, for the picture: in its scene the boss does what the scene says. */
export const doingOf = (foe: Foe, w: World): Doing => (kindOf(foe).boss && w.meet?.plan.doing?.(w.meet.t, w)) || kindOf(foe).doing(foe, w);
export const bossOf = (w: World): Foe | undefined => w.foes.find((foe) => kindOf(foe).boss);

export function startMeeting(w: World, plan: Meeting): void {
  w.meet = { plan, t: (plan === w.level.second ? w.returned : w.met) ? plan.again : 0, staged: false, risen: false, told: 0, skips: false };
  w.meet.told = (plan.cues ?? []).filter(({ at }) => at < w.meet!.t).length;
  // Whatever was still going on is over.
  [w.bolts, w.zones] = [[], []];
  for (const foe of [...w.foes]) if (!kindOf(foe).boss) fell(w, foe, false, "away");
  if (w.sight) w.events.push({ kind: "sight-ends" });
  if (w.blanket) w.events.push({ kind: "blanket-ends" });
  [w.sight, w.embrace, w.angel, w.stand, w.blanket, w.collapse] = [null, null, null, null, null, null];
  plan.begins?.(w);
  tellOf(w, "start");
  // The short one begins with both of them in their places.
  if (w.meet.t >= plan.rises) bringBoss(w);
  if (w.meet.t < plan.stages) return;
  setHero(w);
  tellOf(w, "staged");
}
export function skipMeeting(w: World): void {
  if (w.meet && w.meet.t >= LEAST) w.meet.skips = true;
}

function tellOf(w: World, what: string): void {
  const { x, y, z } = bossOf(w) ?? w.meet?.plan.hero ?? w.hero;
  w.events.push({ kind: "own", what: `meet-${what}`, x, y, z });
}
function setHero(w: World): void {
  const { hero } = w;
  const { x, y, z, heading } = w.meet!.plan.hero;
  Object.assign(hero, {
    x, y, z, was: { x, y, z }, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, yaw: heading, pitch: -0.06, aiming: false, sprinting: false, dodging: null, diving: null, dodgeWait: 0, leap: null, casting: null,
    aired: 0, fellFrom: y, snared: 0, tangled: 0, bound: 0, slowed: 1, lulled: 1, draped: 0, shaken: 0, blurred: 0, pinned: null, reloading: 0, drawing: 0, cool: 0, shots: weaponStats(hero.weapon, w.upgrades.has(hero.weapon)).shots,
  });
  hero.on = footing(w, hero, 1)?.floor ?? null;
  hero.steady = { x, y: hero.y, z, yaw: heading };
  w.meet!.staged = true;
}
function bringBoss(w: World): void {
  const { beat } = w.meet!.plan;
  // Some levels let whoever is waiting wander off to a place out of his sight; the boss comes where it is written.
  w.beats[beat]!.queue.length = 0;
  const arrival = w.level.beats.find(({ id }) => id === beat)?.comes?.[0];
  if (arrival) bring(w, arrival, beat);
  w.meet!.risen = true;
}
/** Where he stands and what he does now, before anybody else moves. */
function direct(w: World): void {
  const { plan, t } = w.meet!;
  const boss = bossOf(w);
  if (!boss) return;
  const at = plan.place?.(t, w);
  if (!at) return;
  boss.was = { x: boss.x, y: boss.y, z: boss.z };
  // A leap of more than a metre in one step is a cut, and nobody should see him fly there.
  const jumps = Math.hypot(at.x - boss.x, at.y - boss.y, at.z - boss.z) > 1;
  Object.assign(boss, { x: at.x, y: at.y, z: at.z, heading: at.heading });
  if (jumps) boss.was = { x: at.x, y: at.y, z: at.z };
}

function finish(w: World): void {
  const { plan, staged, risen } = w.meet!;
  if (!staged || Math.hypot(w.hero.x - plan.hero.x, w.hero.z - plan.hero.z) > 0.05) setHero(w);
  if (!risen) bringBoss(w);
  const boss = bossOf(w);
  if (boss) {
    const { home } = boss;
    Object.assign(boss, { x: home.x, y: home.y, z: home.z, was: { ...home }, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0 });
    boss.on = footing(w, boss, 1)?.floor ?? null;
    if (plan.place) boss.heading = Math.atan2(w.hero.x - boss.x, w.hero.z - boss.z);
    // His own rules bring him out of his arrival, however far he was in it; nobody hears it twice.
    const told = w.events.length;
    w.meet = null;
    for (let i = 0; boss.mood === "rise" && i < 900; i++) moveFoe(w, boss, STEP);
    w.events.length = told;
    if (boss.mood === "rise") moodOf(boss, "chase");
    // It has shown its new form in the scene.
    if (boss.own.shows) boss.own.shows = 0;
    if (typeof boss.own.wait === "number") boss.own.wait = Math.max(boss.own.wait, BREATH);
  }
  w.meet = null;
  [w.bolts, w.zones] = [[], []];
  w.hero.safe = 1;
  plan.ends?.(w);
  tellOf(w, "end");
}

/** One step of the scene, on his own time. */
export function stepMeeting(w: World): void {
  const meet = w.meet!;
  const { plan } = meet;
  meet.t += STEP;
  w.hero.safe = 0.5;
  if (meet.skips || meet.t >= plan.lasts) return finish(w);
  if (!meet.staged && meet.t >= plan.stages) {
    setHero(w);
    tellOf(w, "staged");
  }
  if (!meet.risen && meet.t >= plan.rises) bringBoss(w);
  direct(w);
  for (const { at, what } of (plan.cues ?? []).slice(meet.told)) {
    if (meet.t < at) break;
    meet.told++;
    tellOf(w, what);
  }
}
/** While it lasts he only looks where he is turned. */
export const ordersIn = (w: World, orders: Orders): Orders => ({ ...STAND, yaw: w.hero.yaw, pitch: w.hero.pitch, eye: orders.eye });
