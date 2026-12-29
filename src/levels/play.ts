import { addDiveBar, canSprint, DIVE, DIVE_BAR, diveOn, type DiveState, divePaceOf, dives, HERO, loads, runs, STEP, stepDiveBar, takes, trigger } from "../arena/banisher";
import { type Hand, isHand, paceOf, slowOf, type Spell, SPELL_NAMES, SPELLS, UPGRADED_SPELLS, withCard } from "../arena/cards";
import { followHand, rollUpgradeChoices, type UpgradeId, UPGRADES } from "../arena/upgrades";
import { WEAPON_NAMES, type WeaponName, weaponStats } from "../arena/weapons";
import { createAiState, recordAttackEnd, recordAttackStart, stepCoordinator, stepPerception, traceTeleport } from "./ai";
import { canTrickle, createDirector, stepDirector } from "./director";
import { lodInterval, shapeMotion } from "./nav";
import { cast, moveCards } from "./cards";
import { fooledBy, meetsDouble, sleepsOn } from "./new-cards";
import { dancesOn, dragOf, hangs } from "./third-cards";
import { noNewCards } from "./new-cards-state";
import { PERFECT, stepBrink, watchBrink } from "./perfect";
import { isBetween, kindOf, markBetween, takeForm, tuneOf } from "./bars";
import { FOES } from "./foes";
import { carry, castRay, footing, isClear, isSteady, pushOut, walk } from "./ground";
import { fell } from "./blows";
import { detonateCluster, gain, isAloft, shoot } from "./hits";
import { isMeeting, ordersIn, sceneOf, startMeeting, stepMeeting } from "./meet";
import {
  alongPath, type Arrival, type Banisher, type Beat, type Bolt, chance, type Change, clamp, type Cluster, flatGap, floorAt, type Foe, headingTo, heal, hurt, inZone, isMark, isSafe, type Level, moodOf, near, type Orders,
  pathAt, PINNED, recordMoodTransition, setBack, shove, tell, turnTo, type World, type Zone,
  type Spot,
} from "./world";

/** A level at play: `createWorld` sets it up, `advance` lets it go on by one step. */

/** Seconds and points that belong to levels alone. */
export const RULES = {
  hero: { tall: 1.75, soft: 5, falls: 15, abyss: 9 },
  /** What a new part gives back. */
  part: { heals: 40, stars: 1 },
  gifts: { heart: 30, star: 1, reach: 1.1 },
  /** Without a way to him for so long, a nightmare comes out again where it first did, or near him. */
  lost: 9,
} as const;

function change(w: World, { adds = [], removes = [] }: Change = {}): void {
  for (const id of adds) w.off.delete(id);
  for (const id of removes) w.off.add(id);
}

export interface Start {
  seed?: number;
  part?: number;
  /** He fell after he had met the boss: the scene is a short one this time. */
  met?: boolean;
  /** The same for the scene of its second form. */
  returned?: boolean;
  /** Straight to the scene in which he meets the boss, for trying it out. */
  meet?: boolean | "second";
  /** Upgrades already earned before this part (preserved across part retries). */
  upgrades?: Iterable<UpgradeId>;
  /** Cards that were offered at the beginning of this part and not chosen from yet. */
  choices?: readonly UpgradeId[];
  /** The cards he holds; the first six when left out. */
  hand?: Hand;
  /** Skip section-transition upgrade offers (for baseline un-upgraded pacing tests). */
  skipUpgradeOffer?: boolean;
  /** Disable dynamic intensity pacing in the director for deterministic trials. */
  directorStatic?: boolean;
}
/** A level from the start of one of its parts on: that is where he goes on when he falls. */
export function createWorld<Own>(level: Level<Own>, { seed = 1, part: from = 0, met = false, returned = false, meet = false, upgrades, choices, hand, skipUpgradeOffer = false, directorStatic = false }: Start = {}): World<Own> {
  const scene = meet === "second" ? level.second : meet ? level.meeting : undefined;
  const last = scene ? level.beats.findIndex(({ id }) => id === scene.beat) : -1;
  const part = last < 0 ? from : level.beats[last]!.part;
  const s = last >= 0 ? (level.beats[last]!.at ?? alongPath(level, scene!.hero)) + 0.1 : part === 0 ? 0 : level.parts[part]!.at + 0.6;
  const at = pathAt(level, s);
  const owned = new Set<UpgradeId>(upgrades ?? []);
  const rounds = Object.fromEntries(WEAPON_NAMES.map((name) => [name, weaponStats(name, owned.has(name)).shots])) as Record<WeaponName, number>;
  const w: World<Own> = {
    level, floors: level.floors, walls: level.walls, off: new Set(level.off), movers: {},
    foes: [], bolts: [], zones: [], time: 0, dream: 0, s, most: s, part: -1, beats: {}, flags: new Set(), taken: new Set(),
    felled: 0, fired: 0, landed: 0, lostHealth: 0, over: false, won: null, events: [], luck: seed >>> 0, ids: 1,
    sight: null, embrace: null, angel: null, stand: null, blanket: null, collapse: null, ...noNewCards(), hand: [...(isHand(hand) ? hand : SPELL_NAMES)],
    upgrades: owned, pendingChoices: choices?.length ? [...choices] : null, ...(skipUpgradeOffer ? { skipUpgradeOffer: true } : {}), sanctuary: null, clusters: [],
    meet: null, met, returned, ai: createAiState(), director: createDirector(directorStatic), own: undefined as Own,
    hero: {
      x: at.x, y: at.y, z: at.z, was: { x: at.x, y: at.y, z: at.z }, vx: 0, vz: 0, vy: 0, on: null, yaw: at.heading, pitch: 0, aiming: false, sprinting: false, diving: null, diveBar: DIVE_BAR.max, health: HERO.health,
      weapon: "lamplighter", shots: rounds.lamplighter, rounds, drawing: 0,
      cool: 0, reloading: 0, dodging: null, dodgeWait: 0, step: "back", dx: 0, dz: 0, safe: 0, lucidity: part === 0 ? 1 : 2, casting: null, tangled: 0, bound: 0,
      leap: null, steady: { x: at.x, y: at.y, z: at.z, yaw: at.heading }, aired: 0, fellFrom: at.y, kx: 0, kz: 0, slowed: 1, snared: 0,
      lulled: 1, draped: 0, shaken: 0, blurred: 0, pinned: null,
      hand: "right", nightlightShots: 0,
    },
  };
  for (const [name, pose] of Object.entries(level.movers ?? {})) w.movers[name] = { now: { ...pose }, was: { ...pose } };
  for (const [index, beat] of level.beats.entries()) {
    const past = beat.part < part || index < last;
    w.beats[beat.id] = { begun: past ? 0 : null, done: past ? 0 : null, queue: past ? [] : [...(beat.comes ?? [])] };
    if (!past) continue;
    change(w, beat.first);
    change(w, beat.then);
    if (beat.until && typeof beat.until === "object" && "flag" in beat.until) w.flags.add(beat.until.flag);
  }
  w.part = part;
  if (level.rules) w.own = level.rules.create(w);
  const under = footing(w, w.hero, 1);
  if (under) [w.hero.y, w.hero.on] = [under.y, under.floor];
  w.hero.was = { x: w.hero.x, y: w.hero.y, z: w.hero.z };
  w.events.push({ kind: "part", part });
  return w;
}

/** Directly grant an upgrade (updates magazine capacity & refills if currently held). */
export function grantUpgrade(w: World, id: UpgradeId): boolean {
  const def = UPGRADES[id];
  if (!def || w.upgrades.has(id)) return false;
  w.upgrades.add(id);
  if (def.kind === "weapon") {
    const weapon = def.target as WeaponName;
    const maxShots = weaponStats(weapon, true).shots;
    w.hero.rounds[weapon] = maxShots;
    if (w.hero.weapon === weapon) {
      w.hero.shots = maxShots;
      w.hero.reloading = 0;
    }
  }
  w.events.push({ kind: "upgrade-chosen", id });
  return true;
}

/** Choose one of the pending section-transition upgrade cards and resume combat. */
export function chooseUpgrade(w: World, id: UpgradeId): boolean {
  if (!w.pendingChoices || !w.pendingChoices.includes(id)) return false;
  if (!grantUpgrade(w, id)) return false;
  w.pendingChoices = null;
  return true;
}

/** When he may change his cards: before the first step, and while there is an upgrade to choose. */
export const maySwap = (w: World): boolean => !w.over && w.won === null && (w.time === 0 || w.pendingChoices !== null);
/** Lays a card in the place of the one on its key. It costs nothing, and an awakening stays with its card. What is offered follows the hand. */
export function swapCard(w: World, spell: Spell): boolean {
  if (!maySwap(w) || w.hand.includes(spell)) return false;
  w.hand = withCard(w.hand, spell);
  if (w.pendingChoices) {
    w.pendingChoices = followHand(w.pendingChoices, spell, w.upgrades, w.hand);
    // Nothing is left that he could choose.
    if (w.pendingChoices.length === 0) w.pendingChoices = null;
  }
  w.events.push({ kind: "swap", spell });
  return true;
}

// ---------- The banisher ----------

function moveHero(w: World, orders: Orders): void {
  const { hero } = w;
  hero.was = { x: hero.x, y: hero.y, z: hero.z };
  carry(w, hero);
  hero.yaw = orders.yaw;
  hero.pitch = orders.pitch;
  hero.aiming = orders.aim && !hero.leap;
  if (takes(hero, orders.weapon)) w.events.push({ kind: "switch", weapon: hero.weapon });
  const gun = weaponStats(hero.weapon, w.upgrades.has(hero.weapon));
  for (const clock of ["drawing", "cool", "safe", "dodgeWait", "tangled", "bound", "snared", "draped", "shaken", "blurred"] as const) hero[clock] = Math.max(0, hero[clock] - STEP);
  const blanketBoost = w.blanket ? (w.blanket.upgraded ? UPGRADED_SPELLS : SPELLS).blanket.reloadBoost : 1;
  const sightBoost = w.sight?.upgraded ? UPGRADED_SPELLS.sight.reloadBoost : 1;
  if (loads(hero, gun, blanketBoost * sightBoost * hero.lulled)) w.events.push({ kind: "loaded" });
  if (!hero.leap && hero.on && (orders.dodge || orders.dive) && !hero.diving && hero.dodgeWait === 0) w.brink = watchBrink(w, orders);
  const dive = !hero.leap && hero.on ? dives(hero, orders) : null;
  if (dive) {
    w.events.push({ kind: "dive", step: dive.step, x: hero.x, y: hero.y, z: hero.z, slowMo: Boolean(dive.slowMo) });
    if (hero.snared > 0 || hero.draped > 0 || hero.pinned) w.events.push({ kind: "freed" });
    [hero.snared, hero.draped, hero.pinned] = [0, 0, null];
  }
  hero.lulled = 1;
  hero.sprinting = canSprint(hero, orders, Boolean(hero.leap || !hero.on || hero.snared > 0));
  if (hero.leap) {
    leapOn(w);
    stepDiveBar(hero);
  } else {
    if (hero.diving) {
      const lands = diveOn(hero, hero.diving, hero.on !== null);
      if (lands) w.events.push({ kind: "diveLand", x: hero.x, y: hero.y, z: hero.z, slowMo: Boolean(lands.slowMo) });
    } else runs(hero, orders, hero.snared > 0 ? 0 : hero.slowed, !hero.on);
    const aired = hero.on === null;
    const [y, vy] = [hero.y, hero.vy];
    walk(w, hero, hero.vx + hero.kx, hero.vz + hero.kz, HERO.radius, RULES.hero.tall, STEP, true);
    holdBack(w);
    [hero.kx, hero.kz] = [near(hero.kx, 0, 0.09), near(hero.kz, 0, 0.09)];
    fallOn(w, aired, y, vy);
    takeOff(w);
    if (!hero.on) hero.sprinting = false;
  }
  hero.slowed = 1;
  if (!hero.leap) {
    for (const foe of w.foes) {
      const tune = tuneOf(foe);
      if ((hero.diving && hero.diving.t <= DIVE.slide) || isAloft(foe) || tune.ghost || hero.y > foe.y + tune.tall || foe.y > hero.y + RULES.hero.tall + 0.3) continue;
      const [dx, dz] = [hero.x - foe.x, hero.z - foe.z];
      const gap = Math.hypot(dx, dz);
      const least = HERO.radius + tune.radius;
      if (gap >= least) continue;
      // Not over an edge: he gives way only where there is ground.
      const k = (least - gap) / (gap || 1);
      walk(w, hero, ((gap ? dx * k : least) / STEP) * 0.5, ((dz * k) / STEP) * 0.5, HERO.radius, RULES.hero.tall, STEP);
    }
  }

  if (orders.cast) {
    cast(w, orders.cast, orders);
    if (hero.casting) hero.sprinting = false;
  }
  const pulls = trigger(hero, orders, gun);
  if (pulls.loads) w.events.push({ kind: "reload" });
  if (!pulls.fires) return;
  const inSanctuary =
    w.sanctuary !== null &&
    Math.hypot(hero.x - w.sanctuary.x, hero.z - w.sanctuary.z) <= w.sanctuary.radius &&
    Math.abs(hero.y - w.sanctuary.y) <= 2.5;
  hero.cool = gun.every * (inSanctuary ? UPGRADED_SPELLS.stand.sanctuaryCoolScale : 1);
  shoot(w, orders.eye);
  if (hero.shots === 0) w.events.push({ kind: "empty" });
}

/** A pinned shadow: at the end of it he goes no further. */
function holdBack(w: World): void {
  const { hero } = w;
  if (!hero.pinned) return;
  hero.pinned.t -= STEP;
  const far = flatGap(hero, hero.pinned);
  if (hero.pinned.t <= 0 || far > PINNED * 2) hero.pinned = null;
  else if (far > PINNED) {
    const back = (far - PINNED) / far / STEP;
    walk(w, hero, (hero.pinned.x - hero.x) * back, (hero.pinned.z - hero.z) * back, HERO.radius, RULES.hero.tall, STEP);
  }
}

function takeOff(w: World): void {
  const { hero } = w;
  if (!hero.on || hero.dodging !== null || hero.snared > 0 || hero.pinned) return;
  for (const leap of w.level.leaps ?? []) {
    if (leap.id !== undefined && w.off.has(leap.id)) continue;
    const { from, to } = leap;
    if (Math.abs(hero.y - from.y) > 1.2) continue;
    const way = headingTo(from, to);
    const [dx, dz] = [hero.x - from.x, hero.z - from.z];
    const [on, aside] = [dx * Math.sin(way) + dz * Math.cos(way), dx * Math.cos(way) - dz * Math.sin(way)];
    const fast = hero.vx * Math.sin(way) + hero.vz * Math.cos(way);
    if (on < -0.55 || on > 1.2 || Math.abs(aside) > (leap.wide ?? 1) || fast < 2.2) continue;
    hero.leap = { over: { ...leap, from: { x: hero.x, y: hero.y, z: hero.z } }, t: 0, lasts: leap.lasts ?? 0.7 };
    hero.on = null;
    hero.sprinting = false;
    w.events.push({ kind: "leap" });
    return;
  }
}
function leapOn(w: World): void {
  const { hero } = w;
  const { over, lasts } = hero.leap!;
  const t = (hero.leap!.t += STEP);
  const k = Math.min(1, t / lasts);
  const { from, to, high = 0.9 } = over;
  [hero.vx, hero.vz] = [(to.x - from.x) / lasts, (to.z - from.z) / lasts];
  [hero.x, hero.y, hero.z] = [from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k + high * 4 * k * (1 - k), from.z + (to.z - from.z) * k];
  if (k < 1) return;
  hero.leap = null;
  const under = footing(w, hero, 1.2);
  [hero.on, hero.vy, hero.fellFrom, hero.aired] = [under?.floor ?? null, 0, hero.y, 0];
  if (under) hero.y = under.y;
  // He keeps to his feet, and not to all of his speed.
  [hero.vx, hero.vz] = [hero.vx * 0.5, hero.vz * 0.5];
  w.events.push({ kind: "landed", hard: false });
}
function fallOn(w: World, aired: boolean, y: number, vy: number): void {
  const { hero } = w;
  if (hero.on) {
    if (aired) {
      const drop = hero.fellFrom - hero.y;
      w.events.push({ kind: "landed", hard: drop > 3 });
      if (drop > RULES.hero.soft) hurt(w, Math.min(30, (drop - RULES.hero.soft) * 6), hero);
      void vy;
    }
    [hero.aired, hero.fellFrom] = [0, hero.y];
    if (!w.foes.some((foe) => foe.mood === "lunge" && flatGap(foe, hero) < 2) && isSteady(w, hero)) hero.steady = { x: hero.x, y: hero.y, z: hero.z, yaw: hero.yaw };
    return;
  }
  if (!aired) hero.fellFrom = y;
  hero.aired += STEP;
  if (hero.fellFrom - hero.y < (w.level.abyss ?? RULES.hero.abyss)) return;
  setBack(w, hero.steady, RULES.hero.falls);
}

// ---------- Nightmares and what they throw ----------

export function bring(w: World, one: Arrival, beat: string): Foe {
  const kind = FOES[one.who];
  const y = one.y ?? floorAt(w, { x: one.x, y: w.hero.y + 1, z: one.z }, 3);
  const at = { x: one.x, y, z: one.z };
  const foe: Foe = {
    ...at, id: w.ids++, who: one.who, was: { ...at }, home: { ...at }, vy: 0, on: null, heading: one.heading ?? headingTo(at, w.hero), health: kind.tune.health, mood: "rise", t: 0, attack: null, at: 0,
    vx: 0, vz: 0, kx: 0, kz: 0, side: chance(w) < 0.5 ? 1 : -1, struck: false, rests: 0, way: 0, pace: { ahead: 0, left: 0 }, beat, lost: 0, own: {},
  };
  foe.on = footing(w, foe, 1)?.floor ?? null;
  kind.starts?.(w, foe, one.own ?? {});
  w.foes.push(foe);
  tell(w, "rise", foe);
  return foe;
}

/** Steps a boss out of its arrival without emitting events or leaving `w.meet` changed. */
export function settleRise(w: World, boss: Foe): void {
  const { events, meet } = w;
  [w.events, w.meet] = [[], null];
  try {
    for (let i = 0; boss.mood === "rise" && i < 900; i++) moveFoe(w, boss, STEP);
  } finally {
    [w.events, w.meet] = [events, meet];
  }
  if (boss.mood === "rise") moodOf(boss, "chase");
}

/** One step of a nightmare. For whoever is fooled the golden double is the banisher: that is all it takes to go for it, strike it and miss him. */
export function moveFoe(w: World, foe: Foe, dt: number): void {
  // The kite has it: its card moves it.
  if (hangs(w, foe)) return;
  const double = w.walker || foe.fooled ? fooledBy(w, foe) : null;
  if (!double) return stepFoe(w, foe, dt);
  const { hero } = w;
  w.hero = double;
  try {
    stepFoe(w, foe, dt);
  } finally {
    w.hero = hero;
  }
}
function stepFoe(w: World, foe: Foe, dt: number): void {
  const { think, boss, tune } = kindOf(foe);
  // A scene that moves the boss has said where he was.
  if (!(boss && w.meet?.plan.place)) foe.was = { x: foe.x, y: foe.y, z: foe.z };
  if (!tune.flies && !tune.rooted) carry(w, foe);
  foe.t += dt;
  if (foe.attack !== null) foe.at += dt;
  if (foe.mood === "held") return;
  // In the scene he only arrives, and does what the scene tells him.
  if (w.meet && boss && (w.meet.plan.doing || foe.mood !== "rise")) {
    [foe.vx, foe.vz, foe.vy] = [0, 0, 0];
    foe.pace = { ahead: 0, left: 0 };
    return;
  }
  if (!boss && foe.mood !== "rise") {
    const interval = lodInterval(w, foe);
    if (interval === 1 || (Math.round(w.time / STEP) + foe.id) % interval === 0) {
      stepPerception(w, foe, dt * interval);
    }
  }
  const prevMood = foe.mood;
  if (!sleepsOn(foe, dt) && !dancesOn(w, foe, dt)) think(w, foe, dt);
  if (!w.foes.includes(foe)) return;
  if (foe.mood !== prevMood) {
    recordMoodTransition(w, foe, prevMood, foe.mood);
    if (!boss && prevMood !== "windup" && foe.mood === "windup") recordAttackStart(w, foe);
    if (!boss && prevMood === "lunge" && foe.mood !== "lunge") recordAttackEnd(w, foe);
  }
  if (foe.steer?.waitMode !== undefined) shapeMotion(foe, dt);
  const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
  const before = { x: foe.x, z: foe.z };
  if (!tune.rooted) {
    const [vx, vz] = [foe.vx + foe.kx, foe.vz + foe.kz];
    if (tune.flies) {
      foe.x += vx * dt;
      foe.z += vz * dt;
      foe.y += foe.vy * dt;
      if (!tune.ghost) pushOut(w, foe, tune.radius, tune.tall);
    } else walk(w, foe, vx, vz, tune.radius, tune.tall, dt);
    [foe.kx, foe.kz] = [near(foe.kx, 0, 0.06, dt), near(foe.kz, 0, 0.06, dt)];
  }
  const [mx, mz] = dt > 0 ? [(foe.x - before.x) / dt - foe.kx, (foe.z - before.z) / dt - foe.kz] : [0, 0];
  foe.pace = { ahead: mx * sin + mz * cos, left: mx * cos - mz * sin };
  foe.way += foe.pace.ahead * dt;
  if (!tune.rooted && !tune.ghost && foe.mood !== "rise") {
    for (const other of w.foes) {
      const [its, big] = [tuneOf(other), kindOf(other).boss];
      if (other === foe || other.mood === "rise" || its.ghost || Math.abs(other.y - foe.y) > 1.5) continue;
      const [ox, oz] = [foe.x - other.x, foe.z - other.z];
      const apart = Math.hypot(ox, oz);
      const least = tune.radius + its.radius + 0.15;
      if (apart >= least || apart === 0 || (tune.heavy && !its.heavy) || (boss && !big)) continue;
      const k = ((least - apart) / apart) * 0.5 / Math.max(dt, 1e-4);
      if (tune.flies) [foe.x, foe.z] = [foe.x + ox * k * dt, foe.z + oz * k * dt];
      else if (foe.on) walk(w, foe, ox * k, oz * k, tune.radius, tune.tall, dt);
    }
  }
  if (boss || tune.rooted) return;
  if (foe.y < Math.min(foe.home.y, w.hero.y) - 9) return fell(w, foe, false, "away");
  // Whoever cannot come to him for long comes out again where he can be met.
  const stuck = foe.mood === "chase" && (foe.lost > 0 || (Math.hypot(foe.pace.ahead, foe.pace.left) < 0.2 && flatGap(foe, w.hero) > tune.near + 1.5));
  foe.lost = stuck ? foe.lost + dt : 0;
  if (foe.mood === "chase" && flatGap(foe, w.hero) > 30) foe.lost += dt;
  if (foe.lost < RULES.lost) return;
  traceTeleport(w, foe, "lost-failsafe");
  const on = flatGap(foe.home, w.hero) > 16 ? meetingPlace(w) : foe.home;
  Object.assign(foe, { x: on.x, y: on.y, z: on.z, was: { x: on.x, y: on.y, z: on.z }, vy: 0, lost: 0 });
  foe.on = footing(w, foe, 1)?.floor ?? null;
  moodOf(foe, "rise", "lost-failsafe", w);
  tell(w, "rise", foe);
}

/** A little ahead of him, or behind him when something stands between: never beyond a gate that may be waiting for this very one to fall. */
function meetingPlace(w: World): ReturnType<typeof pathAt> {
  const chest = (at: Spot): [number, number, number] => [at.x, at.y + 1, at.z];
  return [5, 3].map((far) => pathAt(w.level, w.s + far)).find((at) => isClear(w, chest(w.hero), chest(at))) ?? pathAt(w.level, Math.max(0, w.s - 5));
}

function moveBolt(w: World, bolt: Bolt, dt: number): boolean {
  const { hero } = w;
  bolt.was = { x: bolt.x, y: bolt.y, z: bolt.z };
  bolt.t += dt;
  const seeks = bolt.homes ? (w.foes.find(({ id }) => id === bolt.by)?.fooled?.body ?? hero) : hero;
  if (bolt.homes) {
    const [flat, up] = [Math.hypot(bolt.vx, bolt.vz), Math.hypot(bolt.vx, bolt.vy, bolt.vz)];
    const way = Math.atan2(bolt.vx, bolt.vz);
    const to = way + clamp(turnTo(way, headingTo(bolt, seeks)), -bolt.homes * dt, bolt.homes * dt);
    [bolt.vx, bolt.vz] = [Math.sin(to) * flat, Math.cos(to) * flat];
    bolt.vy = near(bolt.vy, clamp((seeks.y + 1.1 - bolt.y) * 2, -up, up), 0.2, dt);
  }
  bolt.vy -= bolt.weight * dt;
  const far = Math.hypot(bolt.vx, bolt.vy, bolt.vz) * dt;
  let ends = bolt.t >= bolt.lasts;
  if (!bolt.ghost && far > 1e-6) {
    const { far: free, what } = castRay(w, [bolt.x, bolt.y, bolt.z], [(bolt.vx * dt) / far, (bolt.vy * dt) / far, (bolt.vz * dt) / far], far + bolt.r * 0.5);
    if (what) {
      const k = clamp((free - bolt.r * 0.5) / far, 0, 1);
      [bolt.x, bolt.y, bolt.z] = [bolt.x + bolt.vx * dt * k, bolt.y + bolt.vy * dt * k, bolt.z + bolt.vz * dt * k];
      ends = true;
    }
  }
  if (!ends) [bolt.x, bolt.y, bolt.z] = [bolt.x + bolt.vx * dt, bolt.y + bolt.vy * dt, bolt.z + bolt.vz * dt];
  const high = clamp(bolt.y, hero.y + 0.3, hero.y + 1.65);
  if (Math.hypot(bolt.x - hero.x, bolt.y - high, bolt.z - hero.z) < bolt.r + 0.28 && !isSafe(hero) && !isMark(bolt)) {
    hurt(w, bolt.damage, bolt, bolt.push);
    ends = true;
  }
  if (!ends && meetsDouble(w, bolt)) ends = true;
  if (!ends) return true;
  w.events.push({ kind: "bolt", bolt: bolt.kind, what: "burst", x: bolt.x, y: bolt.y, z: bolt.z });
  if (bolt.leaves) {
    const y = floorAt(w, bolt, 0.5);
    if (bolt.y - y < 1.5) w.zones.push({ ...bolt.leaves, id: w.ids++, t: 0, hit: null, x: bolt.x, y, z: bolt.z });
  }
  return false;
}

function moveZone(w: World, zone: Zone, dt: number): boolean {
  const { hero } = w;
  const was = zone.t;
  zone.t += dt;
  if (was < zone.warn && zone.t >= zone.warn) w.events.push({ kind: "zone", zone: zone.kind, x: zone.x, y: zone.y, z: zone.z });
  if (zone.t < zone.warn) return true;
  zone.x += (zone.vx ?? 0) * dt;
  zone.z += (zone.vz ?? 0) * dt;
  if (zone.grows && zone.r !== undefined) {
    zone.r += zone.grows * dt;
    if (zone.inner !== undefined) zone.inner += zone.grows * dt;
  }
  if (zone.hit !== null) zone.hit += dt;
  if (inZone(zone, hero, 0.15)) {
    if (zone.slows !== undefined && hero.on && hero.dodging === null) hero.slowed = Math.min(hero.slowed, zone.slows);
    if (zone.damage > 0 && (zone.hit === null || (zone.every !== null && zone.hit >= zone.every)) && hurt(w, zone.damage, zone, zone.push ?? 0)) zone.hit = 0;
  }
  return zone.t < zone.warn + zone.lasts;
}

// ---------- The way through ----------

const isDone = (w: World, beat: Beat): boolean => {
  const { queue, begun } = w.beats[beat.id]!;
  const { until } = beat;
  if (until === "now") return true;
  if (until && "seconds" in until) return w.time - begun! >= until.seconds;
  if (until && "reach" in until) return w.s >= until.reach;
  if (until && "flag" in until) return w.flags.has(until.flag);
  return queue.length === 0 && !w.foes.some((foe) => foe.beat === beat.id);
};

/** Whoever goes straight to the scene of the second form has never fought the first: it arrives broken. */
function breaksFirst(w: World, at: Spot): Foe | undefined {
  const arrival = w.level.beats.find(({ id }) => id === w.level.meeting?.beat)?.comes?.[0];
  if (!arrival) return undefined;
  const boss = bring(w, { ...arrival, x: at.x, y: at.y, z: at.z }, "");
  markBetween(boss);
  return boss;
}

function moveBeats(w: World): void {
  const { level, hero } = w;
  if (!hero.leap) w.s = alongPath(level, hero, w.s);
  w.most = Math.max(w.most, w.s);
  const next = level.parts[w.part + 1];
  if (next && w.s >= next.at && level.beats.every(({ part, id, until }) => part > w.part || w.beats[id]!.done !== null || (until !== undefined && until !== "now"))) {
    w.part++;
    heal(w, RULES.part.heals);
    gain(w, RULES.part.stars);
    w.hero.diveBar = DIVE_BAR.max;
    w.events.push({ kind: "part", part: w.part });
    if (!w.skipUpgradeOffer && !next.plain) {
      const choices = rollUpgradeChoices(w.upgrades, () => chance(w), 3, w.hand);
      if (choices.length > 0) {
        w.pendingChoices = choices;
        w.events.push({ kind: "upgrade-offer", choices, part: w.part });
      }
    }
  }
  for (const beat of level.beats) {
    const state = w.beats[beat.id]!;
    if (state.done !== null) continue;
    if (state.begun === null) {
      const may = (beat.at === undefined || w.s >= beat.at) && (beat.after === undefined || w.beats[beat.after]!.done !== null) && beat.part <= w.part;
      // Whoever still has an upgrade to choose does that first, and then meets the boss.
      const scene = sceneOf(level, beat.id);
      if (!may || (w.pendingChoices !== null && scene)) continue;
      state.begun = w.time;
      change(w, beat.first);
      const broken = beat.turns && (w.foes.find(isBetween) ?? (scene && breaksFirst(w, beat.turns)));
      if (broken) takeForm(w, broken, beat.turns!, beat.id);
      w.events.push({ kind: "beat", beat: beat.id, says: scene ? null : (beat.says ?? null) });
      if (scene) startMeeting(w, scene);
    }
    if (isMeeting(w, beat.id)) continue;
    let here = w.foes.filter((foe) => foe.beat === beat.id).length;
    let room = (beat.most ?? 5) - here;
    for (const one of [...state.queue]) {
      if (room <= 0) break;
      if (w.time - state.begun < (one.after ?? 0) || here > (one.left ?? Infinity)) continue;
      if (here > 0 && !FOES[one.who].boss && !canTrickle(w, beat.id, beat.most ?? 5)) break;
      state.queue.splice(state.queue.indexOf(one), 1);
      bring(w, one, beat.id);
      here++;
      room--;
    }
    if (!isDone(w, beat)) continue;
    state.done = w.time;
    change(w, beat.then);
    w.events.push({ kind: "done", beat: beat.id });
  }
  for (const [index, gift] of (level.gifts ?? []).entries()) {
    if (w.taken.has(index) || Math.hypot(gift.x - hero.x, gift.y - hero.y, gift.z - hero.z) > RULES.gifts.reach) continue;
    if (gift.what === "heart" ? hero.health >= HERO.health : hero.lucidity >= SPELLS.stars) continue;
    w.taken.add(index);
    if (gift.what === "heart") heal(w, RULES.gifts.heart);
    else gain(w, RULES.gifts.star);
    w.events.push({ kind: "gift", what: gift.what, index, x: gift.x, y: gift.y, z: gift.z });
  }
}
/** How long the end is looked at once the last beat is done. */
const endsAfter = (w: World): number => Math.max(3, ...w.level.beats.filter(({ part }) => part === w.level.parts.length - 1).flatMap(({ comes = [] }) => comes.map(({ who }) => FOES[who].boss?.ends ?? 0)));

function moveCluster(w: World, cluster: Cluster): boolean {
  cluster.t += STEP;
  cluster.vy -= 14 * STEP;
  const speed = Math.hypot(cluster.vx, cluster.vy, cluster.vz);
  const stepDist = speed * STEP;
  if (stepDist > 1e-6) {
    const { far, what } = castRay(w, [cluster.x, cluster.y, cluster.z], [cluster.vx / speed, cluster.vy / speed, cluster.vz / speed], stepDist + 0.12);
    if (what) {
      const k = clamp((far - 0.12) / stepDist, 0, 1);
      cluster.x += cluster.vx * STEP * k;
      cluster.y += cluster.vy * STEP * k;
      cluster.z += cluster.vz * STEP * k;
      cluster.vx *= -0.4;
      cluster.vz *= -0.4;
    } else {
      cluster.x += cluster.vx * STEP;
      cluster.y += cluster.vy * STEP;
      cluster.z += cluster.vz * STEP;
    }
  }
  const floor = floorAt(w, cluster, 0.6);
  if (cluster.y < floor + 0.12) {
    cluster.y = floor + 0.12;
    cluster.vy = Math.abs(cluster.vy) * 0.45;
    cluster.vx *= 0.7;
    cluster.vz *= 0.7;
  }
  if (cluster.t < cluster.fuse) return true;
  detonateCluster(w, cluster);
  return false;
}

/** The bullet time costs him nothing. Where there was too little of it, he gets what it would have cost. */
function divedPerfectly(w: World, dive: DiveState): void {
  const { hero } = w;
  addDiveBar(hero, dive.slowMo ? (dive.drained ?? 0) : DIVE_BAR.cost);
  dive.perfect = true;
  gain(w, PERFECT.stars);
  w.events.push({ kind: "perfect", x: hero.x, y: hero.y, z: hero.z });
}

/** One step of the level. */
export function advance(w: World, orders: Orders): void {
  if (w.over) return;
  if (w.pendingChoices !== null) {
    if (orders.chooseUpgrade) chooseUpgrade(w, orders.chooseUpgrade);
    return;
  }
  if (w.meet) {
    stepMeeting(w);
    // Also in the step in which it ends: he looks where the scene has turned him, not where he looked before it.
    orders = ordersIn(w, orders);
  }
  w.time += STEP;
  const dt = STEP * (paceOf(w) / divePaceOf(w.hero.diving));
  w.dream += dt;
  for (const mover of Object.values(w.movers)) mover.was = { ...mover.now };
  w.level.rules?.step(w, dt);
  moveHero(w, orders);
  if (w.hero.diving && stepBrink(w, advance)) divedPerfectly(w, w.hero.diving);
  moveCards(w);
  if (w.clusters.length > 0) w.clusters = w.clusters.filter((cluster) => moveCluster(w, cluster));
  stepCoordinator(w, dt);
  for (const foe of [...w.foes]) if (w.foes.includes(foe)) moveFoe(w, foe, dt * slowOf(w, foe) * dragOf(w, foe));
  w.bolts = w.bolts.filter((bolt) => moveBolt(w, bolt, dt));
  w.zones = w.zones.filter((zone) => moveZone(w, zone, dt));
  stepDirector(w, dt);
  moveBeats(w);
  if (w.won === null && w.level.beats.every(({ id }) => w.beats[id]!.done !== null)) {
    w.won = 0;
    [w.bolts, w.zones] = [[], []];
    for (const foe of [...w.foes]) fell(w, foe, false, "away");
  }
  if (w.won !== null && w.hero.health > 0) {
    if ((w.won += STEP) < endsAfter(w)) return;
    w.over = true;
    w.events.push({ kind: "won" });
    return;
  }
  if (w.hero.health > 0) return;
  w.over = true;
  w.events.push({ kind: "over" });
}
export type { Banisher };
export { shove };
