import { type Boss, KINDS, toDrum, TUNE } from "../../arena/fight";
import { type Attack, ATTACK_NAMES, ATTACKS, BOSS, createBoss, handAt, slumpAt, sweepAt } from "../../arena/marionette";
import { isThere, walk } from "../ground";
import {
  blow, chance, type Foe, type FoeKind, headingTo, heal, hurt, isSafe, moodOf, near, strikeUp, turnTo, type World,
} from "../world";
import { shapes } from "./marionette-shapes";

/**
 * The Marionette as a level boss: the arena's exact rules (`src/arena/marionette.ts`) wired onto `World`, `WallPost`
 * pillars and `FoeKind`. `foe.own` keeps the arena's `Boss` fields so `scripts/arena/marionette/effects.ts` draws it directly.
 */

export interface MarionetteOwn extends Boss {
  only: Attack | null;
}

const CHOICE: readonly (readonly Attack[])[] = [["sweep", "drop", "hand", "strings"], ATTACK_NAMES, ATTACK_NAMES];
const HERO_TALL = 1.75;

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

function slump(w: World, foe: Foe<MarionetteOwn>, seconds: number): void {
  strikeUp(w, foe, null);
  moodOf(foe, "stagger");
  foe.rests = seconds;
  tellBoss(w, "slump", foe);
}

function chooseAttack(w: World, boss: MarionetteOwn, gap: number): Attack {
  if (boss.only) return boss.only;
  if (boss.last[0] === "snare" && w.hero.bound > 0 && gap < ATTACKS.sweep.far) return "sweep";
  const fits = CHOICE[boss.phase]!.filter((name) => gap >= ATTACKS[name].near && gap <= ATTACKS[name].far);
  const fresh = fits.filter((name) => !boss.last.slice(0, 2).includes(name));
  const from = fresh.length ? fresh : fits.filter((name) => name !== boss.last[0]);
  const weight = (name: Attack): number => 1 + (boss.last.includes(name) ? boss.last.indexOf(name) : 6);
  let left = chance(w) * from.reduce((sum, name) => sum + weight(name), 0);
  return from.find((name) => (left -= weight(name)) <= 0) ?? from[0] ?? "strings";
}

function doAttack(w: World, foe: Foe<MarionetteOwn>, dt: number, toHero: number, gap: number): void {
  const { hero } = w;
  const boss = foe.own;
  const name = foe.attack as Attack;
  // `moveFoe` already added `dt` before calling `think`.
  const speedUp = BOSS.quick[boss.phase];
  const was = foe.at - dt;
  const at = (foe.at = was + dt * speedUp);
  const crosses = (when: number): boolean => was < when && at >= when;
  const follow = (until: number): void => {
    if (at < until) foe.heading += turnTo(foe.heading, toHero) * (1 - 0.82 ** (dt * 60));
  };
  const posts = postsIn(w, foe.y);
  let [vx, vz] = [0, 0];
  switch (name) {
    case "sweep": {
      const own = ATTACKS.sweep;
      follow(own.aims);
      if (crosses(own.blow[0])) {
        moodOf(foe, "lunge");
        blow(w, foe);
        tellBoss(w, "sweep", foe);
      }
      const [a, b] = [sweepAt(Math.max(own.blow[0], was)), sweepAt(Math.min(own.blow[1], at))];
      const rel = turnTo(foe.heading, toHero);
      if (foe.mood === "lunge" && !foe.struck && a !== null && b !== null && gap < own.reach + TUNE.hero.radius && rel < a + 0.14 && rel > b - 0.14 && !isSafe(hero)) {
        foe.struck = true;
        hurt(w, own.damage, foe, 6);
      }
      if (crosses(own.blow[1])) moodOf(foe, "rest");
      break;
    }
    case "drop": {
      const own = ATTACKS.drop;
      follow(own.up);
      if (crosses(own.up)) tellBoss(w, "up", foe);
      if (at > own.up && at < own.lands) {
        if (at < own.aims) {
          boss.target = { x: hero.x, z: hero.z };
          // Keep inside the circular arena or level walls near where it started.
          const far = Math.hypot(boss.target.x, boss.target.z);
          if (posts.length > 0 && far > TUNE.floor - 1.2) {
            boss.target.x = (boss.target.x / far) * (TUNE.floor - 1.2);
            boss.target.z = (boss.target.z / far) * (TUNE.floor - 1.2);
          }
        }
        foe.heading += turnTo(foe.heading, toHero) * (1 - 0.8 ** (dt * 60));
        foe.x = near(foe.x, boss.target.x, 0.07, dt);
        foe.z = near(foe.z, boss.target.z, 0.07, dt);
      }
      if (crosses(own.aims)) moodOf(foe, "lunge");
      if (crosses(own.lands)) {
        [foe.x, foe.z] = [boss.target.x, boss.target.z];
        blow(w, foe);
        tellBoss(w, "drop", foe);
        if (Math.hypot(hero.x - foe.x, hero.z - foe.z) < own.radius + TUNE.hero.radius * 0.5 && !isSafe(hero)) hurt(w, own.damage, foe, 7);
        moodOf(foe, "rest");
      }
      break;
    }
    case "hand": {
      const own = ATTACKS.hand;
      follow(own.aims);
      if (crosses(own.out[0])) {
        const way = [Math.sin(foe.heading), 0, Math.cos(foe.heading)] as const;
        const stops = posts.filter(({ h }) => h > 1.2).map(({ x, z, r, h }) => toDrum([foe.x, 1.2, foe.z], way, x, z, r, 0, h) - 0.3);
        boss.reach = Math.max(1.5, Math.min(own.reach, ...stops));
        moodOf(foe, "lunge");
        blow(w, foe);
        tellBoss(w, "hand", foe);
      }
      if (crosses(own.back[0])) foe.struck = false;
      const far = handAt(at, boss.reach);
      if (far !== null && !foe.struck && Math.hypot(foe.x + Math.sin(foe.heading) * far - hero.x, foe.z + Math.cos(foe.heading) * far - hero.z) < own.radius + TUNE.hero.radius && !isSafe(hero)) {
        foe.struck = true;
        hurt(w, own.damage, foe, 5);
      }
      if (crosses(own.back[1])) moodOf(foe, "rest");
      break;
    }
    case "strings": {
      const own = ATTACKS.strings;
      follow(own.marks[2]);
      own.marks.forEach((when, i) => {
        if (!crosses(when)) return;
        const heading = i === 0 ? toHero : boss.lanes[0] ? boss.lanes[0].heading + (i === 1 ? 1.15 : -1.15) + (chance(w) - 0.5) * 0.5 : toHero + i;
        boss.lanes.push({ x: hero.x + hero.vx * 0.3, z: hero.z + hero.vz * 0.3, heading, t: 0, struck: false });
      });
      if (crosses(own.marks[0])) {
        moodOf(foe, "lunge");
        blow(w, foe);
      }
      if (crosses(own.marks[2] + own.falls)) moodOf(foe, "rest");
      break;
    }
    case "snare": {
      const own = ATTACKS.snare;
      follow(own.aims);
      if (crosses(own.throws)) {
        const from = { x: foe.x + Math.sin(foe.heading) * 1.1, z: foe.z + Math.cos(foe.heading) * 1.1 };
        boss.snare = { ...from, was: { ...from }, heading: foe.heading, far: 1.1, caught: false };
        moodOf(foe, "lunge");
        blow(w, foe);
        tellBoss(w, "snare", foe);
      }
      if (crosses(own.throws + 0.4)) moodOf(foe, "rest");
      break;
    }
    case "whirl": {
      const own = ATTACKS.whirl;
      const [from, to] = own.spins;
      follow(from);
      if (crosses(from)) {
        moodOf(foe, "lunge");
        blow(w, foe);
        tellBoss(w, "whirl", foe);
      }
      if (at < from || at > to) break;
      const turn = turnTo(foe.heading, toHero);
      foe.heading += Math.max(-own.turns * dt, Math.min(own.turns * dt, turn));
      const fast = own.speed * Math.min(1, (at - from) / 0.3, (to - at) / 0.25 + 0.2);
      vx = Math.sin(foe.heading) * fast;
      vz = Math.cos(foe.heading) * fast;
      if (gap < own.reach + TUNE.hero.radius && !isSafe(hero)) hurt(w, own.damage, foe, 6);
      const hitPost = posts.some(({ x, z, r }) => Math.hypot(foe.x + vx * dt - x, foe.z + vz * dt - z) < r + KINDS.marionette.radius + 0.1);
      if (hitPost) {
        [foe.vx, foe.vz] = [0, 0];
        tellBoss(w, "tangled", foe);
        slump(w, foe, BOSS.slack.post);
        return;
      }
      break;
    }
  }
  [foe.vx, foe.vz] = [vx, vz];
  if (at >= ATTACKS[name].seconds) {
    if (name === "whirl") slump(w, foe, BOSS.slack.whirl);
    else {
      strikeUp(w, foe, null);
      moodOf(foe, "chase");
    }
  }
}

function moveStrings(w: World, foe: Foe<MarionetteOwn>, dt: number): void {
  const { hero } = w;
  const boss = foe.own;
  const { strings, snare: own } = ATTACKS;
  for (const lane of boss.lanes) {
    const falls = lane.t < strings.falls && lane.t + dt >= strings.falls;
    lane.t += dt;
    if (falls) tellBoss(w, "lane", { x: lane.x, y: foe.y, z: lane.z });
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
    if (gap > 2) walk(w, hero, (dx / gap) * own.drags, (dz / gap) * own.drags, TUNE.hero.radius, HERO_TALL, dt);
    return;
  }
  snare.far += own.speed * dt;
  snare.x += Math.sin(snare.heading) * own.speed * dt;
  snare.z += Math.cos(snare.heading) * own.speed * dt;
  const posts = postsIn(w, foe.y);
  if (Math.hypot(snare.x - hero.x, snare.z - hero.z) < own.radius + TUNE.hero.radius && !isSafe(hero)) {
    hurt(w, own.damage, snare, 0);
    [hero.tangled, hero.bound, snare.caught] = [own.pulls, own.binds, true];
    tellBoss(w, "snared", hero);
  } else if (snare.far > own.reach || posts.some(({ x, z, r, h }) => h > own.up && Math.hypot(snare.x - x, snare.z - z) < r)) {
    boss.snare = null;
  }
}

export const marionette: FoeKind = {
  tune: { ...KINDS.marionette, tall: 4, heavy: true },
  shapes,
  boss: { title: "The Marionette", marks: BOSS.phases, ends: BOSS.ends },
  starts(_, foe, own) {
    foe.own = { ...createBoss(foe.id), only: typeof own.only === "string" ? (own.only as Attack) : null } satisfies MarionetteOwn;
  },
  aloft: (foe) => foe.attack === "drop" && foe.at > ATTACKS.drop.up && foe.at < ATTACKS.drop.lands,
  danger(foe) {
    if (foe.attack === null) return null;
    const at = foe.at;
    switch (foe.attack as Attack) {
      case "sweep": return at < ATTACKS.sweep.blow[0] ? ATTACKS.sweep.blow[0] - at : null;
      case "drop": return at < ATTACKS.drop.lands ? ATTACKS.drop.lands - at : null;
      case "hand": return at < ATTACKS.hand.out[0] ? ATTACKS.hand.out[0] - at : null;
      case "strings": return at < ATTACKS.strings.marks[0] + ATTACKS.strings.falls ? ATTACKS.strings.marks[0] + ATTACKS.strings.falls - at : null;
      case "snare": return at < ATTACKS.snare.throws ? ATTACKS.snare.throws - at : null;
      case "whirl": return at < ATTACKS.whirl.spins[0] ? ATTACKS.whirl.spins[0] - at : null;
    }
  },
  takes(w, foe: Foe<MarionetteOwn>, { points, by }) {
    if (foe.mood === "rise" || marionette.aloft?.(foe)) return 0;
    if (by === "angel" || by === "stand" || by === "collapse") {
      slump(w, foe, BOSS.slack[by]);
    }
    return points;
  },
  think(w, foe: Foe<MarionetteOwn>, dt) {
    const boss = foe.own;
    const own = KINDS.marionette;
    moveStrings(w, foe, dt);
    const { hero } = w;
    const [dx, dz] = [hero.x - foe.x, hero.z - foe.z];
    const gap = Math.hypot(dx, dz) || 1;
    const toHero = headingTo(foe, hero);
    [foe.vx, foe.vz] = [0, 0];

    const next = boss.phase < 2 && foe.health <= own.health * (BOSS.phases as readonly number[])[boss.phase]!;
    if (next && foe.mood !== "rise" && !marionette.aloft?.(foe)) {
      boss.phase = (boss.phase + 1) as 0 | 1 | 2;
      boss.lanes = [];
      heal(w, BOSS.heals);
      slump(w, foe, BOSS.slack.snap);
      tellBoss(w, "snap", foe);
      return;
    }
    if (foe.mood === "rise") {
      if (foe.t >= own.rise) moodOf(foe, "chase");
      return;
    }
    if (w.flags.has("midnight-scene")) {
      foe.heading += turnTo(foe.heading, toHero) * (1 - 0.88 ** (dt * 60));
      foe.t = 0;
      return;
    }
    if (foe.mood === "stagger") {
      if (foe.t >= foe.rests) moodOf(foe, "chase");
      return;
    }
    if (foe.attack !== null) {
      doAttack(w, foe, dt, toHero, gap);
      return;
    }
    foe.heading += turnTo(foe.heading, toHero) * (1 - 0.88 ** (dt * 60));
    const inward = Math.max(-0.6, Math.min(1, (gap - BOSS.keeps) * 1.2));
    const around = 0.45 * foe.side * (1 - Math.abs(inward));
    foe.vx = ((dx / gap) * inward + (dz / gap) * around) * own.speed;
    foe.vz = ((dz / gap) * inward - (dx / gap) * around) * own.speed;
    if (foe.t < BOSS.waits[boss.phase]) return;
    [foe.vx, foe.vz] = [0, 0];
    foe.side = chance(w) < 0.5 ? 1 : -1;
    const picked = chooseAttack(w, boss, gap);
    boss.last = [picked, ...boss.last].slice(0, 6);
    strikeUp(w, foe, picked);
    moodOf(foe, "windup");
  },
  doing(foe: Foe<MarionetteOwn>) {
    if (foe.mood === "rise") return { act: "rise", t: foe.t };
    if (foe.mood === "stagger") return { act: "slump", t: slumpAt({ t: foe.t, rests: foe.rests } as Parameters<typeof slumpAt>[0]) };
    if (foe.attack !== null) return { act: foe.attack, t: foe.at };
    return { act: Math.hypot(foe.pace.ahead, foe.pace.left) > 0.25 ? "walk" : "idle", t: null };
  },
  falls(w, foe: Foe<MarionetteOwn>) {
    foe.own.lanes = [];
    foe.own.snare = null;
    w.hero.tangled = 0;
    w.hero.bound = 0;
    w.flags.add("marionette-fell");
  },
};
