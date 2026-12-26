import { blocked, type Block, type Fight, heal, hurt, isSafe, KINDS, near, POSTS, settle, STEP, toDrum, TUNE, turnTo } from "./fight";

/**
 * The boss: the Marionette, a giant puppet on red strings. Six attacks, and each has its own way out. It tires itself
 * out as well: after some of them, and whenever a third of it is gone, it hangs slack in its strings and its head,
 * with the crack where it can be hurt, sinks within reach. One attack is one movement of the model, `at` seconds in.
 */

export const ATTACKS = {
  /** Its left arm mows from its left to its right, all around its front: step back out of reach, or stand behind it. */
  sweep: { seconds: 2.1, aims: 0.7, blow: [0.95, 1.25], from: 1.8, to: -1.7, reach: 4.6, damage: 18, near: 0, far: 5.2 },
  /** The strings snatch it up out of sight, and it falls on the ring that follows him: leave the ring late. */
  drop: { seconds: 3.2, up: 0.7, aims: 1.55, lands: 1.95, radius: 2.9, damage: 26, near: 3, far: 30 },
  /** Its right hand flies out on its string, straight ahead, hangs there and comes back: step aside, and stay there. */
  hand: { seconds: 2.5, aims: 0.75, out: [0.95, 1.3], back: [1.6, 2.05], reach: 11, radius: 0.62, damage: 16, near: 3.2, far: 11 },
  /** Three rows of strings stab down across the floor, one after another, where a red line warned: find the gaps. */
  strings: { seconds: 3, marks: [0.35, 0.8, 1.25], falls: 0.85, stays: 0.45, wide: 0.5, damage: 12, near: 0, far: 30 },
  /** A noose: whom it catches is dragged in and cannot play cards. Hide behind a post, or tear loose with a dodge. */
  snare: { seconds: 1.9, aims: 0.75, throws: 0.85, speed: 12, reach: 13, up: 1.2, radius: 0.55, damage: 6, pulls: 1.3, drags: 5.2, binds: 4, near: 4.5, far: 13 },
  /** It whirls after him with both arms out. Lure it into a post and it winds its own strings around it. */
  whirl: { seconds: 3.4, spins: [0.85, 3.2], speed: 4.3, turns: 1.8, reach: 2.4, damage: 14, near: 0, far: 9 },
} as const;
export type Attack = keyof typeof ATTACKS;
export const ATTACK_NAMES = Object.keys(ATTACKS) as Attack[];

export const BOSS = {
  /** Shares of its health at which strings snap and it goes on harder; how long it waits between attacks then, and how fast they go. */
  phases: [0.7, 0.35], waits: [1.1, 0.75, 0.35], quick: [1, 1, 1.18],
  /** How near it comes while it waits. */
  keeps: 4.6,
  /** Seconds it hangs slack: after a whirl, wound around a post, when strings snap, and under spells. */
  slack: { whirl: 2.6, post: 4.6, snap: 4.2, angel: 3, stand: 2.4, collapse: 3.5 },
  /** What the cards do to it. Embrace only reaches it while it hangs slack. */
  angel: 2.5, embrace: 250, stand: 1.5, collapse: 1.8,
  /** It has so much health that a hit on it fills only this share of the stars a hit on another would. */
  stars: 0.35,
  /** It is so wide that all grains of a scattergun meet it; each does only this much. */
  grains: 0.6,
  /** What he gets back when strings snap. */
  heals: 25,
  /** Seconds from its end to the end of the fight. */
  ends: 5.4,
} as const;

/** The model's slump: it falls, hangs for as long as the rules say, and is pulled up again. */
export const SLUMP = { seconds: 3, down: 0.6, up: 0.9 } as const;

/** A row of strings that stab down along a line across the whole floor. */
export interface Lane {
  x: number;
  z: number;
  heading: number;
  t: number;
  struck: boolean;
}
export interface Snare {
  x: number;
  z: number;
  was: { x: number; z: number };
  heading: number;
  /** Metres it has come, and whether it holds him. */
  far: number;
  caught: boolean;
}
export interface Boss {
  id: number;
  phase: 0 | 1 | 2;
  /** The attacks of late, the last one first. */
  last: Attack[];
  /** Where it will come down. */
  target: { x: number; z: number };
  /** How far the hand can fly before a post stops it. */
  reach: number;
  lanes: Lane[];
  snare: Snare | null;
}

/** From these it chooses in each phase: all six by the second. */
const CHOICE: readonly (readonly Attack[])[] = [["sweep", "drop", "hand", "strings"], ATTACK_NAMES, ATTACK_NAMES];

export const bossOf = (f: Fight): Block | undefined => f.blocks.find(({ kind }) => kind === "marionette");

/** Whether it is up in the air, where nothing reaches it and it stands in nobody's way. */
export const isAloft = ({ attack, at = 0 }: Block): boolean => attack === "drop" && at > ATTACKS.drop.up && at < ATTACKS.drop.lands;

/** Seconds into the model's slump. */
export function slumpAt({ t, rests }: Block): number {
  const left = rests - t;
  return left < SLUMP.up ? SLUMP.seconds - Math.max(0, left) : Math.min(t, SLUMP.seconds - SLUMP.up);
}

/** Where the left hand is in its sweep, as a turn away from the way it faces, or null. */
export function sweepAt(at: number): number | null {
  const { blow: [from, to], from: a, to: b } = ATTACKS.sweep;
  return at < from || at > to ? null : a + ((b - a) * (at - from)) / (to - from);
}

/** How far ahead of its middle the flying hand is, in metres, or null while it is on its arm. */
export function handAt(at: number, reach: number): number | null {
  const { out: [a, b], back: [c, d] } = ATTACKS.hand;
  if (at < a || at > d) return null;
  const ease = (k: number): number => 1 - (1 - k) ** 2;
  const k = at < b ? ease((at - a) / (b - a)) : at < c ? 1 : 1 - ((at - c) / (d - c)) ** 2;
  return 0.9 + (reach - 0.9) * k;
}

export function createBoss(id: number): Boss {
  return { id, phase: 0, last: [], target: { x: 0, z: 0 }, reach: ATTACKS.hand.reach, lanes: [], snare: null };
}

const say = (f: Fight, what: Extract<Fight["events"][number], { kind: "boss" }>["what"], { x, z }: { x: number; z: number }, blow = false): void => void f.events.push({ kind: "boss", what, blow, x, z });

/** Lets it hang in its strings for so long. */
export function slump(f: Fight, block: Block, seconds: number): void {
  Object.assign(block, { mood: "stagger", t: 0, struck: false, attack: null, at: 0, rests: seconds });
  say(f, "slump", block);
}

function choose(f: Fight, boss: Boss, gap: number, luck: number): Attack {
  // Whom it has dragged in is mown down.
  if (boss.last[0] === "snare" && f.hero.bound > 0 && gap < ATTACKS.sweep.far) return "sweep";
  const fits = CHOICE[boss.phase]!.filter((name) => gap >= ATTACKS[name].near && gap <= ATTACKS[name].far);
  const fresh = fits.filter((name) => !boss.last.slice(0, 2).includes(name));
  const from = fresh.length ? fresh : fits.filter((name) => name !== boss.last[0]);
  // What it has not done for longest is likelier.
  const weight = (name: Attack): number => 1 + (boss.last.includes(name) ? boss.last.indexOf(name) : 6);
  let left = luck * from.reduce((sum, name) => sum + weight(name), 0);
  return from.find((name) => (left -= weight(name)) <= 0) ?? from[0] ?? "strings";
}

/** Begins an attack; `luck` is a chance from 0 to 1. */
export function attack(f: Fight, block: Block, name: Attack): void {
  Object.assign(block, { attack: name, at: 0, mood: "windup", t: 0, struck: false });
  const boss = f.boss!;
  boss.last = [name, ...boss.last].slice(0, 6);
  say(f, name, block);
}

/** One step of the attack it is in. Gives back the speed it moves with. */
function doAttack(f: Fight, boss: Boss, block: Block, dt: number, toHero: number, gap: number, luck: () => number): [number, number] {
  const { hero } = f;
  const [name, was] = [block.attack!, block.at ?? 0];
  const at = (block.at = was + dt * BOSS.quick[boss.phase]);
  const passes = (when: number): boolean => was < when && at >= when;
  const follow = (until: number): void => {
    if (at < until) block.heading += turnTo(block.heading, toHero) * (1 - 0.82 ** (dt / STEP));
  };
  const hit = (damage: number): void => {
    if (isSafe(hero)) return;
    block.struck = true;
    hurt(f, damage, block.x, block.z);
  };
  const now = (mood: "lunge" | "rest"): void => void Object.assign(block, { mood, t: 0, struck: false });
  let speed: [number, number] = [0, 0];
  switch (name) {
    case "sweep": {
      const own = ATTACKS.sweep;
      follow(own.aims);
      if (passes(own.blow[0])) {
        now("lunge");
        say(f, name, block, true);
      }
      const [a, b] = [sweepAt(Math.max(own.blow[0], was)), sweepAt(Math.min(own.blow[1], at))];
      const rel = turnTo(block.heading, toHero);
      if (block.mood === "lunge" && !block.struck && a !== null && b !== null && gap < own.reach + TUNE.hero.radius && rel < a + 0.14 && rel > b - 0.14) hit(own.damage);
      if (passes(own.blow[1])) now("rest");
      break;
    }
    case "drop": {
      const own = ATTACKS.drop;
      follow(own.up);
      if (passes(own.up)) say(f, "up", block);
      if (at > own.up && at < own.lands) {
        if (at < own.aims) {
          boss.target = { x: hero.x, z: hero.z };
          settle(boss.target, KINDS.marionette.radius);
        }
        block.heading += turnTo(block.heading, toHero) * (1 - 0.8 ** (dt / STEP));
        block.x = near(block.x, boss.target.x, 0.07, dt);
        block.z = near(block.z, boss.target.z, 0.07, dt);
      }
      if (passes(own.aims)) now("lunge");
      if (passes(own.lands)) {
        [block.x, block.z] = [boss.target.x, boss.target.z];
        say(f, name, block, true);
        if (Math.hypot(hero.x - block.x, hero.z - block.z) < own.radius + TUNE.hero.radius * 0.5) hit(own.damage);
        now("rest");
      }
      break;
    }
    case "hand": {
      const own = ATTACKS.hand;
      follow(own.aims);
      if (passes(own.out[0])) {
        const way = [Math.sin(block.heading), 0, Math.cos(block.heading)] as const;
        boss.reach = Math.max(1.5, Math.min(own.reach, ...POSTS.filter(({ h }) => h > 1.2).map(({ x, z, r, h }) => toDrum([block.x, 1.2, block.z], way, x, z, r, 0, h) - 0.3)));
        now("lunge");
        say(f, name, block, true);
      }
      // It can catch him on its way back as well.
      if (passes(own.back[0])) block.struck = false;
      const far = handAt(at, boss.reach);
      if (far !== null && !block.struck && Math.hypot(block.x + Math.sin(block.heading) * far - hero.x, block.z + Math.cos(block.heading) * far - hero.z) < own.radius + TUNE.hero.radius) hit(own.damage);
      if (passes(own.back[1])) now("rest");
      break;
    }
    case "strings": {
      const own = ATTACKS.strings;
      follow(own.marks[2]);
      own.marks.forEach((when, i) => {
        if (!passes(when)) return;
        // The first lies along the way between them; the others cross it, a little ahead of where he runs to.
        const heading = i === 0 ? toHero : boss.lanes[0] ? boss.lanes[0].heading + (i === 1 ? 1.15 : -1.15) + (luck() - 0.5) * 0.5 : toHero + i;
        boss.lanes.push({ x: hero.x + hero.vx * 0.3, z: hero.z + hero.vz * 0.3, heading, t: 0, struck: false });
      });
      if (passes(own.marks[0])) now("lunge");
      if (passes(own.marks[2] + own.falls)) now("rest");
      break;
    }
    case "snare": {
      const own = ATTACKS.snare;
      follow(own.aims);
      if (passes(own.throws)) {
        const from = { x: block.x + Math.sin(block.heading) * 1.1, z: block.z + Math.cos(block.heading) * 1.1 };
        boss.snare = { ...from, was: { ...from }, heading: block.heading, far: 1.1, caught: false };
        now("lunge");
        say(f, name, block, true);
      }
      if (passes(own.throws + 0.4)) now("rest");
      break;
    }
    case "whirl": {
      const own = ATTACKS.whirl;
      const [from, to] = own.spins;
      follow(from);
      if (passes(from)) {
        now("lunge");
        say(f, name, block, true);
      }
      if (at < from || at > to) break;
      const turn = turnTo(block.heading, toHero);
      block.heading += Math.max(-own.turns * dt, Math.min(own.turns * dt, turn));
      const fast = own.speed * Math.min(1, (at - from) / 0.3, (to - at) / 0.25 + 0.2);
      speed = [Math.sin(block.heading) * fast, Math.cos(block.heading) * fast];
      if (gap < own.reach + TUNE.hero.radius) hit(own.damage);
      if (blocked(block, KINDS.marionette.radius, false)) {
        say(f, "tangled", block);
        slump(f, block, BOSS.slack.post);
        return [0, 0];
      }
      break;
    }
  }
  if (at >= ATTACKS[name].seconds) {
    if (name === "whirl") slump(f, block, BOSS.slack.whirl);
    else Object.assign(block, { attack: null, at: 0, mood: "chase", t: 0, struck: false });
  }
  return speed;
}

/** One step of the boss; `luck` gives chances from 0 to 1. */
export function moveMarionette(f: Fight, block: Block, dt: number, luck: () => number): void {
  const { hero } = f;
  const boss = (f.boss ??= createBoss(block.id));
  const own = KINDS.marionette;
  block.was = { x: block.x, z: block.z };
  block.t += dt;
  if (block.mood === "held") return;
  const [dx, dz] = [hero.x - block.x, hero.z - block.z];
  const gap = Math.hypot(dx, dz) || 1;
  const toHero = Math.atan2(dx, dz);
  let [vx, vz] = [0, 0];
  const next = boss.phase < 2 && block.health <= own.health * (BOSS.phases as readonly number[])[boss.phase]!;
  if (next && block.mood !== "rise" && !isAloft(block)) {
    boss.phase++;
    boss.lanes = [];
    heal(f, BOSS.heals);
    slump(f, block, BOSS.slack.snap);
    say(f, "snap", block);
  }
  switch (block.mood) {
    case "rise":
      if (block.t >= own.rise) Object.assign(block, { mood: "chase", t: 0 });
      break;
    case "chase": {
      block.heading += turnTo(block.heading, toHero) * (1 - 0.88 ** (dt / STEP));
      const inward = Math.max(-0.6, Math.min(1, (gap - BOSS.keeps) * 1.2));
      const around = 0.45 * block.side * (1 - Math.abs(inward));
      vx = ((dx / gap) * inward + (dz / gap) * around) * own.speed;
      vz = ((dz / gap) * inward - (dx / gap) * around) * own.speed;
      if (block.t < BOSS.waits[boss.phase]) break;
      [vx, vz] = [0, 0];
      block.side = luck() < 0.5 ? 1 : -1;
      attack(f, block, choose(f, boss, gap, luck()));
      break;
    }
    case "stagger":
      if (block.t >= block.rests) Object.assign(block, { mood: "chase", t: 0 });
      break;
    default:
      if (block.attack) [vx, vz] = doAttack(f, boss, block, dt, toHero, gap, luck);
      else Object.assign(block, { mood: "chase", t: 0 });
  }
  const [sin, cos] = [Math.sin(block.heading), Math.cos(block.heading)];
  block.pace = { ahead: vx * sin + vz * cos, left: vx * cos - vz * sin };
  block.x += (vx + block.kx) * dt;
  block.z += (vz + block.kz) * dt;
  block.way += block.pace.ahead * dt;
  block.kx = near(block.kx, 0, 0.06, dt);
  block.kz = near(block.kz, 0, 0.06, dt);
  if (!isAloft(block)) settle(block, own.radius);
}

/** What it has let loose goes on by itself: the rows of strings, and the noose. */
export function moveStrings(f: Fight, dt: number): void {
  const { boss, hero } = f;
  if (!boss) return;
  const { strings, snare: own } = ATTACKS;
  for (const lane of boss.lanes) {
    const falls = lane.t < strings.falls && lane.t + dt >= strings.falls;
    lane.t += dt;
    if (falls) say(f, "lane", lane, true);
    const beside = Math.abs((hero.x - lane.x) * Math.cos(lane.heading) - (hero.z - lane.z) * Math.sin(lane.heading));
    if (lane.struck || lane.t < strings.falls || lane.t > strings.falls + 0.12 || beside > strings.wide + 0.15 || isSafe(hero)) continue;
    lane.struck = true;
    hurt(f, strings.damage, lane.x, lane.z);
  }
  boss.lanes = boss.lanes.filter(({ t }) => t < strings.falls + strings.stays);

  const { snare } = boss;
  if (!snare) return;
  snare.was = { x: snare.x, z: snare.z };
  if (snare.caught) {
    [snare.x, snare.z] = [hero.x, hero.z];
    if (hero.tangled <= 0) boss.snare = null;
    return;
  }
  snare.far += own.speed * dt;
  snare.x += Math.sin(snare.heading) * own.speed * dt;
  snare.z += Math.cos(snare.heading) * own.speed * dt;
  if (Math.hypot(snare.x - hero.x, snare.z - hero.z) < own.radius + TUNE.hero.radius && !isSafe(hero)) {
    hurt(f, own.damage, snare.x, snare.z);
    [hero.tangled, hero.bound, snare.caught] = [own.pulls, own.binds, true];
    say(f, "snared", hero);
  } else if (snare.far > own.reach || POSTS.some(({ x, z, r, h }) => h > own.up && Math.hypot(snare.x - x, snare.z - z) < r)) boss.snare = null;
}

/** Drags him in while he hangs in the noose; gives back his speed, or null when nothing holds him. */
export function dragged(f: Fight): { vx: number; vz: number } | null {
  const { hero } = f;
  const block = bossOf(f);
  if (hero.tangled <= 0 || !block) return null;
  const [dx, dz] = [block.x - hero.x, block.z - hero.z];
  const gap = Math.hypot(dx, dz) || 1;
  const speed = gap > 2 ? ATTACKS.snare.drags : 0;
  return { vx: (dx / gap) * speed, vz: (dz / gap) * speed };
}
