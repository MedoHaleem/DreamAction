import { type Attack, ATTACKS, BOSS, handAt, type Lane, SLUMP, type Snare, sweepAt } from "../../arena/marionette-acts";
import { HERO, toDrum } from "../../arena/banisher";
import { KINDS } from "../../arena/kinds";
import { FLOOR } from "../../arena/place";
import type { Doing } from "../../arena/shape";
import { type BossOwn, bossDanger, bossDoing, bossMind, bossOwn, type BossPlan, bossTakes, daze, hasPiece, piecesLeft } from "../boss";
import { isThere, walk } from "../ground";
import { rowOf } from "../hits";
import { face, gapTo, go, wayTo } from "../minds";
import { ahead, blow, chance, type Foe, type FoeKind, headingTo, heal, hurt, isSafe, moodOf, near, passes, strikeUp, turnTo, type Volume, type World } from "../world";
import { barAt, isLow, spoolAt, type Spool, SPOOL_RADIUS, SPOOLS } from "./marionette-bar";
import { shapes } from "./marionette-shapes";

/**
 * The Marionette as a level boss. What it had in the arena (`src/arena/marionette.ts`) it still does, by the seconds of the
 * same movements; its mind, its armour and its breaking pieces are those of all bosses (`boss.ts`). Four spools on the
 * wooden bar above it hold its limbs: without an arm's spool the hand of that side does not fly any more, and without a
 * leg's it slips after every sweep. When all four are cut, or little is left of it, the bar falls on its back and it goes
 * on as a spider, on all fours.
 */

export const TUNING = {
  /** Little of what a spool takes goes on into the puppet: one burst meets all four at once. */
  health: 2200, spool: 220, gives: 0.15, falters: 560, hide: 0.45, stagger: 2.4,
  drop: { warn: 1.8, seconds: 3.05, damage: 20 },
  snare: { warn: 0.95, damage: 12 },
  /** It rushes at him, broken strings lashing all around it. */
  flail: { seconds: 3.2, warn: 0.85, ends: 2.4, speed: 4.6, turns: 1.5, reach: ATTACKS.whirl.reach, damage: 18 },
  pounce: { damage: 18 },
  /** Seconds it is down: slipped after a sweep, knocked by a card, wound round a pillar on two legs and on four, out of breath, breaking down. */
  slips: 2.4, knocks: 1.4, winds: 4.6, tangles: 3.5, tires: 1.6, snaps: 2.2, crashes: 3,
  /** How fast it goes on all fours, as a share of its walk. */
  scuttles: 1.4,
} as const;
const { drop: DROP, snare: SNARE, flail: FLAIL } = TUNING;

/** The arena's drawing of an attack, and the second it is in: rushing on all fours it turns like the whirl, it leaps as it dropped, and calls down the same strings. */
export function drawnAs(attack: string, at: number): { attack: Attack; at: number } {
  if (attack === "pounce" || attack === "pluck") return { attack: attack === "pounce" ? "drop" : "strings", at: playedAt(attack, at) };
  if (attack !== "flail") return { attack: attack as Attack, at: playedAt(attack, at) };
  const { spins: [from, to], seconds } = ATTACKS.whirl;
  const { warn, ends, seconds: all } = FLAIL;
  return { attack: "whirl", at: at < warn ? at : at < ends ? from + ((at - warn) / (ends - warn)) * (to - from) : to + ((at - ends) / (all - ends)) * (seconds - to) };
}
/** Seconds of its slack in the arena, and how long this one lasts there: by that the arena knows why it hangs. */
export function slackAs(foe: Foe<MarionetteOwn>): { t: number; rests: number } {
  const all = foe.own.dazed ?? TUNING.stagger;
  const rests = foe.own.dazed === null ? all : foe.own.down === "tangled" ? BOSS.slack.post : foe.own.down === "snap" || foe.own.down === "crash" ? BOSS.slack.snap : all;
  return { t: (foe.t / all) * rests, rests };
}

/** Why it is down: which of its acts shows it. */
type Down = "slump" | "slip" | "crash" | "tangled" | "snap";
export interface MarionetteOwn extends BossOwn {
  /** Where it will come down. */
  target: { x: number; z: number };
  /** How far the hand can fly before a pillar stops it, and whether it is the left one. */
  reach: number;
  left: boolean;
  lanes: Lane[];
  snare: Snare | null;
  crawls: boolean;
  down: Down;
}
type Puppet = Foe<MarionetteOwn>;

const HERO_TALL = 1.75;
/** The noose flies at this height, and so does the hand. */
const UP = 1.2;

const tellBoss = (w: World, what: string, at: { x: number; y?: number; z: number }): void =>
  void w.events.push({ kind: "own", what: `boss-${what}`, x: at.x, y: at.y ?? 0, z: at.z });

function postsIn(w: World, y: number): { x: number; z: number; r: number; h: number }[] {
  const list: { x: number; z: number; r: number; h: number }[] = [];
  for (const wall of w.walls) {
    if (wall.shape !== "post" || !isThere(w, wall) || wall.low > y + 1.2 || wall.high < y + 0.5) continue;
    list.push({ x: wall.x, z: wall.z, r: wall.r, h: wall.high - y });
  }
  return list;
}

/** Puts it down for a while, with its weak spot open. */
function down(w: World, foe: Puppet, why: Down, seconds: number): void {
  const open = foe.mood === "chase" && !foe.own.between;
  daze(w, foe, seconds);
  if (!open) return;
  foe.own.down = why;
  foe.own.wait = 0.6;
  tellBoss(w, "slump", foe);
}

/** The model's own second for a second of an attack: its movements were made for the arena, where two of them warned otherwise. */
export function playedAt(attack: string, at: number): number {
  if (attack === "drop" || attack === "pounce") {
    const { up, lands } = ATTACKS.drop;
    return at < up ? at : at < DROP.warn ? up + ((at - up) / (DROP.warn - up)) * (lands - up) : at + lands - DROP.warn;
  }
  if (attack === "snare") return at < SNARE.warn ? (at / SNARE.warn) * ATTACKS.snare.throws : at + ATTACKS.snare.throws - SNARE.warn;
  return at;
}
/** Where the ring is set, in seconds of the drop. */
const DROP_AIMS = ATTACKS.drop.up + ((ATTACKS.drop.aims - ATTACKS.drop.up) / (ATTACKS.drop.lands - ATTACKS.drop.up)) * (DROP.warn - ATTACKS.drop.up);

const follow = (w: World, foe: Puppet, at: number, until: number, dt: number): void => {
  if (at < until) face(foe, headingTo(foe, w.hero), dt, 0.18);
};

function drop(w: World, foe: Puppet, at: number, dt: number, damage: number): void {
  const { hero } = w;
  const { own } = foe;
  const { up, radius } = ATTACKS.drop;
  follow(w, foe, at, up, dt);
  if (passes(at - dt, dt, up)) tellBoss(w, "up", foe);
  if (at > up && at < DROP.warn) {
    if (at < DROP_AIMS) {
      own.target = { x: hero.x, z: hero.z };
      // Never beyond the rim of the arena, whose middle is the middle of the world.
      const [far, most] = [Math.hypot(hero.x, hero.z), FLOOR - 1.2];
      if (far > most) own.target = { x: (hero.x / far) * most, z: (hero.z / far) * most };
    }
    face(foe, headingTo(foe, hero), dt);
    foe.x = near(foe.x, own.target.x, 0.07, dt);
    foe.z = near(foe.z, own.target.z, 0.07, dt);
  }
  if (!passes(at - dt, dt, DROP.warn)) return;
  [foe.x, foe.z] = [own.target.x, own.target.z];
  blow(w, foe);
  tellBoss(w, "drop", foe);
  if (Math.hypot(hero.x - foe.x, hero.z - foe.z) < radius + HERO.radius * 0.5) hurt(w, damage, foe, 7);
}

/** Three rows of strings, one after another: the first lies where he goes. */
function rows(w: World, foe: Puppet, at: number, dt: number): void {
  const { hero } = w;
  const { lanes } = foe.own;
  const { marks } = ATTACKS.strings;
  const toHero = headingTo(foe, hero);
  follow(w, foe, at, marks[2], dt);
  marks.forEach((when, i) => {
    if (!passes(at - dt, dt, when)) return;
    if (i === 0) blow(w, foe);
    const heading = i === 0 || !lanes[0] ? toHero + i : lanes[0].heading + (i === 1 ? 1.15 : -1.15) + (chance(w) - 0.5) * 0.5;
    lanes.push({ x: hero.x + hero.vx * 0.3, z: hero.z + hero.vz * 0.3, heading, t: 0, struck: false });
  });
}

/** It goes after him and hurts whoever is within reach. Answers whether a pillar stopped it. */
function rush(w: World, foe: Puppet, at: number, dt: number, own: { from: number; to: number; speed: number; turns: number; reach: number; damage: number }): boolean {
  const turn = turnTo(foe.heading, headingTo(foe, w.hero));
  foe.heading += Math.max(-own.turns * dt, Math.min(own.turns * dt, turn));
  const fast = own.speed * Math.min(1, (at - own.from) / 0.3, (own.to - at) / 0.25 + 0.2);
  [foe.vx, foe.vz] = [Math.sin(foe.heading) * fast, Math.cos(foe.heading) * fast];
  if (!foe.struck && gapTo(w, foe) < own.reach + HERO.radius && hurt(w, own.damage, foe, 6)) foe.struck = true;
  return postsIn(w, foe.y).some(({ x, z, r }) => Math.hypot(foe.x + foe.vx * dt - x, foe.z + foe.vz * dt - z) < r + KINDS.marionette.radius + 0.1);
}

const stands = (_: World, foe: Puppet): boolean => !foe.own.crawls;
const crawls = (_: World, foe: Puppet): boolean => foe.own.crawls;

export const plan: BossPlan<MarionetteOwn> = {
  keeps: BOSS.keeps, pause: [1, 0.85, 0.75], falters: TUNING.falters, hide: TUNING.hide, turns: 0.12,
  pieces: Object.fromEntries((Object.keys(SPOOLS) as Spool[]).map((name) => [name, { health: TUNING.spool, gives: TUNING.gives }])),
  attacks: {
    // Whom the noose has dragged in is mown down.
    sweep: {
      seconds: ATTACKS.sweep.seconds, warn: ATTACKS.sweep.blow[0], near: 0, far: ATTACKS.sweep.far, weight: 1.4, may: stands,
      step(w, foe, at, dt) {
        const own = ATTACKS.sweep;
        follow(w, foe, at, own.aims, dt);
        if (passes(at - dt, dt, own.blow[0])) {
          blow(w, foe);
          tellBoss(w, "sweep", foe);
        }
        const [a, b] = [sweepAt(Math.max(own.blow[0], at - dt)), sweepAt(Math.min(own.blow[1], at))];
        const rel = turnTo(foe.heading, headingTo(foe, w.hero));
        if (!foe.struck && at >= own.blow[0] && a !== null && b !== null && gapTo(w, foe) < own.reach + HERO.radius && rel < a + 0.14 && rel > b - 0.14 && hurt(w, own.damage, foe, 6)) foe.struck = true;
        // Nothing holds that leg any more: it goes down on the arm it has just swung.
        if (at >= own.blow[1] + 0.3 && !(hasPiece(foe, "legL") && hasPiece(foe, "legR"))) down(w, foe, "slip", TUNING.slips);
      },
    },
    drop: { seconds: DROP.seconds, warn: DROP.warn, near: ATTACKS.drop.near, far: ATTACKS.drop.far, may: stands, step: (w, foe, at, dt) => drop(w, foe, at, dt, DROP.damage) },
    hand: {
      seconds: ATTACKS.hand.seconds, warn: ATTACKS.hand.out[0], near: ATTACKS.hand.near, far: ATTACKS.hand.far,
      may: (_, foe) => !foe.own.crawls && (hasPiece(foe, "armL") || hasPiece(foe, "armR")),
      step(w, foe, at, dt) {
        const own = ATTACKS.hand;
        // By turns, as long as it has both.
        if (at <= dt * 1.5) foe.own.left = hasPiece(foe, "armL") && (!hasPiece(foe, "armR") || !foe.own.left);
        follow(w, foe, at, own.aims, dt);
        const [s, c] = [Math.sin(foe.heading), Math.cos(foe.heading)];
        if (passes(at - dt, dt, own.out[0])) {
          const stops = postsIn(w, foe.y).filter(({ h }) => h > UP).map(({ x, z, r, h }) => toDrum([foe.x, UP, foe.z], [s, 0, c], x, z, r, 0, h) - 0.3);
          foe.own.reach = Math.max(1.5, Math.min(own.reach, ...stops));
          blow(w, foe);
          tellBoss(w, "hand", foe);
        }
        if (passes(at - dt, dt, own.back[0])) foe.struck = false;
        const far = handAt(at, foe.own.reach);
        if (far !== null && !foe.struck && Math.hypot(foe.x + s * far - w.hero.x, foe.z + c * far - w.hero.z) < own.radius + HERO.radius && hurt(w, own.damage, foe, 5)) foe.struck = true;
      },
    },
    strings: { seconds: ATTACKS.strings.seconds, warn: ATTACKS.strings.marks[0] + ATTACKS.strings.falls, may: stands, step: rows },
    snare: {
      seconds: ATTACKS.snare.seconds + SNARE.warn - ATTACKS.snare.throws, warn: SNARE.warn, near: ATTACKS.snare.near, far: ATTACKS.snare.far, from: 1, may: stands,
      step(w, foe, at, dt) {
        follow(w, foe, at, SNARE.warn - 0.1, dt);
        if (!passes(at - dt, dt, SNARE.warn)) return;
        const from = ahead(foe, 1.1);
        foe.own.snare = { x: from.x, z: from.z, was: { x: from.x, z: from.z }, heading: foe.heading, far: 1.1, caught: false };
        blow(w, foe);
        tellBoss(w, "snare", foe);
      },
    },
    whirl: {
      seconds: ATTACKS.whirl.seconds, warn: ATTACKS.whirl.spins[0], near: ATTACKS.whirl.near, far: ATTACKS.whirl.far, from: 1, may: stands,
      step(w, foe, at, dt) {
        const { spins: [from, to], speed, turns, reach, damage } = ATTACKS.whirl;
        follow(w, foe, at, from, dt);
        if (passes(at - dt, dt, from)) {
          blow(w, foe);
          tellBoss(w, "whirl", foe);
        }
        if (at >= from && at <= to && rush(w, foe, at, dt, { from, to, speed, turns, reach, damage })) {
          [foe.vx, foe.vz] = [0, 0];
          tellBoss(w, "tangled", foe);
          down(w, foe, "tangled", TUNING.winds);
        } else if (at >= ATTACKS.whirl.seconds) down(w, foe, "slump", TUNING.tires);
      },
    },
    flail: {
      seconds: FLAIL.seconds, warn: FLAIL.warn, near: 0, far: 12, weight: 1.6, may: crawls,
      step(w, foe, at, dt) {
        const { warn, ends, speed, turns, reach, damage } = FLAIL;
        follow(w, foe, at, warn, dt);
        if (passes(at - dt, dt, warn)) {
          blow(w, foe);
          tellBoss(w, "whirl", foe);
        }
        if (at < warn || at > ends || !rush(w, foe, at, dt, { from: warn, to: ends, speed, turns, reach, damage })) return;
        [foe.vx, foe.vz] = [0, 0];
        tellBoss(w, "tangled", foe);
        down(w, foe, "tangled", TUNING.tangles);
      },
    },
    pounce: { seconds: DROP.seconds, warn: DROP.warn, near: ATTACKS.drop.near, far: ATTACKS.drop.far, may: crawls, step: (w, foe, at, dt) => drop(w, foe, at, dt, TUNING.pounce.damage) },
    pluck: { seconds: ATTACKS.strings.seconds, warn: ATTACKS.strings.marks[0] + ATTACKS.strings.falls, may: crawls, step: rows },
  },
  changes(w, foe) {
    heal(w, BOSS.heals);
    tellBoss(w, "snap", foe);
    foe.own.lanes = [];
    if (foe.own.phase >= 2) fallsDown(w, foe);
    else down(w, foe, "snap", TUNING.snaps);
  },
  snaps(w, foe) {
    tellBoss(w, "snap", foe);
    if (foe.mood !== "stagger") foe.own.down = "slump";
    if (piecesLeft(foe) > 0 || foe.own.crawls) return;
    // Nothing holds it up any more, however much is left of it.
    if (foe.own.phase < 2) heal(w, BOSS.heals);
    foe.own.phase = 2;
    fallsDown(w, foe);
  },
};
function fallsDown(w: World, foe: Puppet): void {
  if (foe.own.crawls) return;
  foe.own.crawls = true;
  // It may have hung slack already, and falls out of that.
  if (foe.mood === "stagger") moodOf(foe, "chase");
  down(w, foe, "crash", TUNING.crashes);
}

/** The rows fall and the noose flies by themselves, whatever it does meanwhile. */
function moveStrings(w: World, foe: Puppet, dt: number): void {
  const { hero } = w;
  const boss = foe.own;
  const { strings, snare: own } = ATTACKS;
  for (const lane of boss.lanes) {
    if (passes(lane.t, dt, strings.falls)) tellBoss(w, "lane", { x: lane.x, y: foe.y, z: lane.z });
    lane.t += dt;
    const beside = Math.abs((hero.x - lane.x) * Math.cos(lane.heading) - (hero.z - lane.z) * Math.sin(lane.heading));
    if (lane.struck || lane.t < strings.falls || lane.t > strings.falls + 0.12 || beside > strings.wide + 0.15 || isSafe(hero)) continue;
    lane.struck = true;
    hurt(w, strings.damage, lane, 4);
  }
  boss.lanes = boss.lanes.filter(({ t }) => t < strings.falls + strings.stays);

  const { snare } = boss;
  if (!snare) return;
  snare.was = { x: snare.x, z: snare.z };
  if (snare.caught) {
    [snare.x, snare.z] = [hero.x, hero.z];
    if (hero.dodging !== null && hero.tangled > 0) {
      hero.tangled = 0;
      boss.snare = null;
      tellBoss(w, "free", hero);
      return;
    }
    if (hero.tangled <= 0) {
      boss.snare = null;
      return;
    }
    const [dx, dz] = [foe.x - hero.x, foe.z - hero.z];
    const gap = Math.hypot(dx, dz) || 1;
    if (gap > 2) walk(w, hero, (dx / gap) * own.drags, (dz / gap) * own.drags, HERO.radius, HERO_TALL, dt);
    return;
  }
  snare.far += own.speed * dt;
  snare.x += Math.sin(snare.heading) * own.speed * dt;
  snare.z += Math.cos(snare.heading) * own.speed * dt;
  if (Math.hypot(snare.x - hero.x, snare.z - hero.z) < own.radius + HERO.radius && !isSafe(hero)) {
    hurt(w, SNARE.damage, snare, 0);
    [hero.tangled, hero.bound, snare.caught] = [own.pulls, own.binds, true];
    // Torn loose with one dodge, he gets time for the next.
    boss.wait = Math.max(boss.wait, 1.4);
    tellBoss(w, "snared", hero);
  } else if (snare.far > own.reach || postsIn(w, foe.y).some(({ x, z, r, h }) => h > UP && Math.hypot(snare.x - x, snare.z - z) < r)) {
    boss.snare = null;
  }
}

/** The model's slump falls, hangs for as long as it takes, and is pulled up again. */
function stretched(foe: Puppet, seconds: number, falls: number, ends: number): number {
  const all = foe.own.dazed ?? TUNING.stagger;
  const left = all - foe.t;
  return left < ends ? seconds - Math.max(0, left) : Math.min(foe.t, Math.max(falls, seconds - ends));
}
function doing(foe: Puppet): Doing {
  const { own } = foe;
  if (foe.mood === "stagger") {
    if (own.dazed !== null && own.down === "crash") return { act: "crash", t: Math.min(foe.t, TUNING.crashes) };
    if (own.dazed !== null && own.down === "slip") return { act: "slip", t: Math.min(foe.t, TUNING.slips) };
    return { act: own.crawls ? "sprawl" : "slump", t: stretched(foe, SLUMP.seconds, SLUMP.down, SLUMP.up) };
  }
  if (foe.attack !== null) return { act: foe.attack === "hand" && own.left ? "hand-left" : foe.attack, t: playedAt(foe.attack, foe.at) };
  const plain = bossDoing(foe);
  if (!own.crawls || foe.mood === "rise") return plain;
  return { act: plain.act === "walk" ? "crawl" : "crouch", t: null };
}

const LOW_BODY = [[-0.95, 0.95, 0.42], [-0.4, 1.05, 0.46], [0.2, 1.05, 0.46]] as const;
/** On two legs a row of balls from the feet to the head, as the model was measured; on four one from its hips to its shoulders. */
function volumes(foe: Puppet, w: World): Volume[] {
  const { act, t } = doing(foe);
  const [weakUp, weakOut, low, high, ...thirds] = rowOf(w, foe);
  const list: Volume[] = [{ ...ahead(foe, weakOut, 0, weakUp), r: 0.34, weak: true }];
  if (isLow(act) || (act === "crash" && t! > 0.6)) for (const [out, up, r] of LOW_BODY) list.push({ ...ahead(foe, out, 0, up), r });
  else {
    const count = Math.max(3, Math.round((high - low) / 0.6));
    for (let i = 0; i < count; i++) {
      const k = (i + 0.5) / count;
      list.push({ ...ahead(foe, thirds[Math.min(2, Math.floor(k * 3))]!, 0, low + (high - low) * k), r: 0.42 });
    }
  }
  const bar = barAt(act, t);
  for (const name of Object.keys(SPOOLS) as Spool[]) if (hasPiece(foe, name)) list.push({ ...spoolAt(foe, bar, name), r: SPOOL_RADIUS, piece: name });
  return list;
}

const isUp = (foe: Puppet): boolean => (foe.attack === "drop" || foe.attack === "pounce") && foe.at > ATTACKS.drop.up && foe.at < DROP.warn;

export const marionette: FoeKind = {
  tune: { ...KINDS.marionette, health: TUNING.health, stagger: TUNING.stagger, tall: 4, heavy: true },
  shapes,
  boss: { title: "The Marionette", marks: BOSS.phases, ends: BOSS.ends, plan },
  starts(_, foe, given) {
    const own = bossOwn(given, plan.pieces);
    // For trials of what it only does at the end.
    const crawling = own.only !== null && plan.attacks[own.only]?.may === crawls;
    foe.own = { ...own, target: { x: foe.x, z: foe.z }, reach: ATTACKS.hand.reach, left: true, lanes: [], snare: null, crawls: crawling, down: "slump", ...(crawling && { phase: 2 }) } satisfies MarionetteOwn;
  },
  aloft: isUp,
  danger: (foe) => bossDanger(foe),
  volumes,
  takes(w, foe: Puppet, blown) {
    if (foe.mood === "rise" || isUp(foe)) return 0;
    const cost = bossTakes(w, foe, blown);
    // Cards still knock a puppet off its strings.
    if (blown.by !== "shot" && !blown.bypasses) down(w, foe, "slump", TUNING.knocks);
    return cost;
  },
  think(w, foe: Puppet, dt) {
    moveStrings(w, foe, dt);
    if (w.flags.has("midnight-scene") && foe.mood !== "rise") {
      face(foe, headingTo(foe, w.hero), dt, 0.12);
      [foe.vx, foe.vz, foe.t] = [0, 0, 0];
      return;
    }
    bossMind(w, foe, dt);
    if (foe.attack !== null || foe.mood !== "chase") return;
    // It never stands still before him: it is led around him, and on all fours it hurries.
    const [gap, share] = [gapTo(w, foe), foe.own.crawls ? TUNING.scuttles : 1];
    const inward = Math.max(-0.6, Math.min(1, (gap - (foe.own.crawls ? 6 : plan.keeps)) * 1.2));
    if (chance(w) < dt * 0.4) foe.side = foe.side === 1 ? -1 : 1;
    go(foe, wayTo(w, foe), inward, 0.45 * foe.side * (1 - Math.abs(inward)), foe.own.crawls ? KINDS.marionette.speed * share : undefined);
  },
  doing,
  falls(w, foe: Puppet) {
    foe.own.lanes = [];
    foe.own.snare = null;
    w.hero.tangled = 0;
    w.hero.bound = 0;
    strikeUp(w, foe, null);
    w.flags.add("marionette-fell");
  },
};
