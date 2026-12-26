import { meeting } from "../meets/train";
import { kindOf } from "../bars";
import { type BossOwn, press } from "../boss";
import { deal, fell } from "../blows";
import { isAloft } from "../hits";
import {
  alongPath, chance, clamp, flatGap, type Floor, type Foe, headingTo, hurt, isSafe, layZone, type Level, moodOf, type Orders, passes, pathAt, type Pose, smooth, type Spot, STEP, turnTo, type Wall, type WallBox, type World,
} from "../world";
import { ARM, bayAt, BENCHES, BOARDS, CARS, CEILING, COAL, DECOYS, FIXED, GOODS, HALF, HATCHES, LANES, LID, ON_PLATFORM, PIN, PLANK, PLATFORM, ROOF, slabOf, SLIDES, TORN, VAN_DOOR } from "./train-plan";

/**
 * The night train. It stands still, and the world runs past it: the platform slides back, signal arms come from in front,
 * tables slide in a curve, the goods wagon goes over the side. `train-plan.ts` says where everything is.
 */

/** Metres a second, and seconds. */
export const RUN = {
  /** The train at first, how it gathers speed beside the platform, and how fast it is out in the night. */
  first: 1.4, gathers: 0.4, beside: 2.9, away: 3.5, full: 26,
  /** The platform: when its first slab cracks, how fast the end behind him comes nearer, and how long a cracked one holds. */
  crumbles: { from: 0.3, fast: 5, holds: 0.6 },
  /** In front of him it breaks off as well, one slab after another, down to `past` metres beyond the open door: that is the last thing left. */
  breaks: { from: 0.6, every: 0.27, holds: 0.6, past: 7 },
  tunnel: { from: 1, lasts: 6 },
  /** A red light shows its arm so long ahead; seconds between two on the run and in the fight. */
  arms: { ahead: 1.5, run: [1.9, 1.45], fight: 4.6, damage: 14, hits: 30 },
  /** The arms that only the Stoker is tall enough for. */
  high: { from: 11, every: 11, ahead: 3.4, hits: 90, dazes: 2.2 },
  wind: 0.64,
  /** The Conductor is worth a duel on his own train: his health in each beat, and how much of it sends him to another door: after a throw, and on the roofs even before one. */
  duels: { health: { tickets: 330, hatches: 380, curve: 160, uncoupled: 180 } as Readonly<Record<string, number>>, leaves: 45, flees: 110 },
  /** The brake van swings out of step with him: `lines` seconds ahead it is in the middle, and he can leap onto it; `lands` seconds ahead it is `left` enough for the whole side of the torn roof. */
  sway: { wide: 3, period: 4.8, lines: 0.8, middle: 1.35, lands: 0.2, left: 1.2, shows: 1.4 },
  /** Each row starts `lag` seconds after the one before it, as a wave from the door; from swing `points` on the slanted rails lead elsewhere. */
  curve: { first: 1.5, every: 5, warn: 1, slides: 1.1, lag: 0.15, points: 2, damage: 12, hits: 22, drift: 1, shuts: 127 },
  /** The quiet place lasts at least so long. */
  quiet: 6,
  /** Once the pin was held the rest goes `hurries` times as fast. */
  boards: { from: 1.8, every: 1.35, holds: 1.1, hurries: 3 },
  /** In his last third the Stoker's fire is too much for the walls of the tender: they crack, and fall outwards. After that a gust comes from one side or the other, seen `warns` seconds before. */
  opens: { falls: 1.3, gone: 2.9 },
  gusts: { first: 3, every: 6, warns: 0.9, lasts: 1.6, push: 1.2 },
} as const;

interface Arm {
  mover: string;
  lane: number;
  z: number;
  high: boolean;
  /** Seconds since its light went red. */
  t: number;
}
/** What the picture may want to know besides the movers. */
export interface TrainOwn {
  /** How fast the world runs past, and how many metres have run past so far. */
  speed: number;
  rolled: number;
  /** 0 in the lamplight, 1 in the tunnel. */
  dark: number;
  /** How far the floor leans in the curve, -1 to 1: above 0 towards +x. */
  lean: number;
  /** Signal arms on their way, the seconds until the next, and how many there have been. */
  arms: Arm[];
  next: number;
  signals: number;
  /** How far each hatch is open, 0 to 1. */
  lids: number[];
  /** Whether a leap over the gap would land on the brake van if he ran now: the gold lamp. */
  lined: boolean;
  /** The same for the second leap, from the van to the whole side of the torn roof. */
  lands: boolean;
  /** Seconds since the walls of the tender began to give way, or null while they stand. */
  opens: number | null;
  /** A gust over the open tender: the way it blows, and its seconds; it pushes only after its warning. */
  gust: { way: 1 | -1; t: number } | null;
  /** Slabs of the platform that have cracked, and that are gone: counted from behind him, and `ahead` from its far end. */
  cracked: number;
  gone: number;
  ahead: { cracked: number; gone: number };
  /** The same for the bays of the goods wagon, and the seconds by which they go. */
  boards: { cracked: number; gone: number; t: number };
  /** On which side the tables rest: 1 at +x. */
  side: 1 | -1;
  curved: number;
  /** Swings that are over. */
  swings: number;
  /** Whoever a table has hit in this swing: nightmares by number, and -1 for him. */
  crushed: number[];
  /** Seconds since each beat began, on the dream's clock, for as long as the level goes on. */
  clocks: Record<string, number>;
}
type Train = World<TrainOwn>;

const own = (w: Train, what: string, at: Spot, loud = 1): void => void w.events.push({ kind: "own", what, x: at.x, y: at.y, z: at.z, loud });
/** Seconds since a beat of this visit began, or null; `running` only until it is done. */
const since = (w: Train, id: string): number | null => w.own.clocks[id] ?? null;
const running = (w: Train, id: string): number | null => (w.beats[id]!.done === null ? since(w, id) : null);
const wasDone = (w: Train, id: string): boolean => w.beats[id]!.done !== null;
/** Puts a mover somewhere else at once, instead of moving it there. */
const jump = (w: Train, name: string, pose: Partial<Pose>): void => {
  const { now, was } = w.movers[name]!;
  Object.assign(now, pose);
  Object.assign(was, now);
};
/** Out of sight, for what is not needed at present. */
const AWAY = -300;

// ---------- The platform ----------

const slabEnd = (i: number): number => PLATFORM.from + PLATFORM.slab * i;
function rollOut(w: Train, dt: number): void {
  const { own: o, hero } = w;
  const aboard = w.flags.has("aboard");
  const most = aboard ? RUN.full : RUN.beside;
  if (since(w, "platform") === null) return;
  o.speed = Math.min(most, o.speed + (aboard ? RUN.away : RUN.gathers) * dt);
  const platform = w.movers.platform!;
  platform.now.z -= o.speed * dt;
  if (aboard) {
    if (platform.now.z < -160 && platform.now.y > AWAY) jump(w, "platform", { y: AWAY });
    return;
  }
  const t = since(w, "platform")!;
  const crack = (i: number, what: string): void => own(w, what, { x: PLATFORM.x, y: 0, z: platform.now.z + slabEnd(i + 0.5) });
  const front = (t - RUN.crumbles.from) * RUN.crumbles.fast;
  while (o.cracked + o.ahead.cracked < PLATFORM.count && front > PLATFORM.slab * o.cracked) crack(o.cracked++, "slab cracks");
  while (o.gone < o.cracked && front - RUN.crumbles.holds * RUN.crumbles.fast > PLATFORM.slab * o.gone) {
    w.off.add(`slab ${o.gone}`);
    crack(o.gone++, "slab falls");
  }
  // The far end comes towards him, until only the open door is left.
  const { ahead } = o;
  const { from, every, holds, past } = RUN.breaks;
  const last = (): number => PLATFORM.count - 1 - ahead.cracked;
  while (last() > o.cracked && t > from + every * ahead.cracked && platform.now.z + slabEnd(last()) > VAN_DOOR.z + past) crack(PLATFORM.count - 1 - ahead.cracked++, "slab cracks");
  while (ahead.gone < ahead.cracked && t > from + every * ahead.gone + holds) {
    const i = PLATFORM.count - 1 - ahead.gone++;
    w.off.add(`slab ${i}`);
    crack(i, "slab falls");
  }
  // Whoever falls goes on further along the platform, or in the van when there is none left.
  const back = platform.now.z + slabEnd(o.cracked + 2.5);
  const left = o.cracked + 3 < PLATFORM.count - ahead.cracked && platform.now.z + slabEnd(PLATFORM.count - ahead.cracked) > VAN_DOOR.z + 1;
  if (!hero.leap) hero.steady = left ? { x: PLATFORM.x, y: 0, z: Math.min(back, VAN_DOOR.z), yaw: 0 } : { x: -1.5, y: 0, z: 19, yaw: 0 };
  if (hero.on && hero.x > -HALF) {
    w.flags.add("aboard");
    own(w, "aboard", hero);
  }
}

// ---------- Signal arms ----------

const laneOf = (x: number): number => LANES.reduce((best, lane, i) => (Math.abs(lane.x - x) < Math.abs(LANES[best]!.x - x) ? i : best), 0);
const eta = (w: Train, arm: Arm, z: number): number => (arm.z - z) / w.own.speed;

/** A light goes red over one lane, and its arm is on its way: it reaches him in so many seconds. */
function signal(w: Train, lane: number, high: boolean): void {
  const { own: o, hero } = w;
  const names = high ? [`high arm ${LANES[lane]!.name}`] : [0, 1].map((i) => `arm ${LANES[lane]!.name} ${i}`);
  const mover = names.find((name) => !o.arms.some((arm) => arm.mover === name));
  if (mover === undefined) return;
  const ahead = high ? RUN.high.ahead : RUN.arms.ahead;
  const [z, y] = [hero.z + ahead * o.speed, high ? 0 : ROOF];
  o.arms.push({ mover, lane, z, high, t: 0 });
  o.signals++;
  jump(w, mover, { x: 0, y, z });
  own(w, high ? "high signal" : "signal", { x: LANES[lane]!.x, y: y + ARM.high, z });
  if (high) return;
  // The strip on the roof only warns; the arm itself hurts.
  const [from, to] = [Math.max(CARS.sleeperBack[0], hero.z - 3), Math.min(CARS.sleeperFront[1], hero.z + 11)];
  layZone(w, null, { x: LANES[lane]!.x, y: ROOF, z: (from + to) / 2 }, { kind: "signal", warn: ahead, lasts: 0.2, damage: 0, hw: ARM.half, hd: (to - from) / 2 });
}
function sweep(w: Train, dt: number): void {
  const { own: o, hero } = w;
  for (const arm of o.arms) {
    const was = arm.z;
    arm.t += dt;
    arm.z -= o.speed * dt;
    w.movers[arm.mover]!.now.z = arm.z;
    const { x } = LANES[arm.lane]!;
    const met = (body: Spot, r: number): boolean => was >= body.z && arm.z < body.z && Math.abs(body.x - x) < ARM.half + r;
    if (!arm.high && met(hero, 0.15) && hero.y > ROOF - 0.9 && hero.y < ROOF + ARM.high && !isSafe(hero)) {
      hurt(w, RUN.arms.damage, { x: hero.x, y: hero.y + 1.4, z: hero.z + 1 }, 6);
      own(w, "arm hits", hero);
    }
    for (const foe of [...w.foes]) {
      const { tune } = kindOf(foe);
      if (isAloft(foe) || foe.mood === "held" || !met(foe, tune.radius * (arm.high ? 0.9 : 0.6))) continue;
      const [low, high] = arm.high ? ARM.tall : [ROOF + ARM.low, ROOF + ARM.high];
      if (foe.y + tune.tall < low || foe.y > high) continue;
      own(w, "arm hits", { x: foe.x, y: Math.min(high, foe.y + tune.tall * 0.8), z: foe.z }, 1.4);
      if (arm.high && kindOf(foe).boss) press(w, foe as Foe<BossOwn>, RUN.high.hits, RUN.high.dazes);
      else batter(w, foe, RUN.arms.hits, [0, 0, -1]);
    }
  }
  for (const arm of o.arms) if (arm.z < hero.z - 45) jump(w, arm.mover, { y: AWAY });
  o.arms = o.arms.filter((arm) => arm.z >= hero.z - 45);
}
/** What the train itself does to a nightmare. */
function batter(w: Train, foe: Foe, points: number, way: [number, number, number]): void {
  const { boss, tune } = kindOf(foe);
  deal(w, foe, boss ? "trap" : "ram", { points, way, push: 1, weak: Boolean(boss) });
  if (!w.foes.includes(foe) || boss || tune.heavy || foe.mood === "stagger") return;
  moodOf(foe, "stagger");
}
function signals(w: Train, dt: number): void {
  const { own: o, hero } = w;
  o.next -= dt;
  const his = laneOf(hero.x);
  const run = running(w, "arms");
  const fight = running(w, "hatches");
  const boss = running(w, "stoker");
  if (o.next <= 0 && run !== null) {
    // Mostly where he is, so that he has to go; it gets quicker towards the end.
    const lane = chance(w) < 0.75 ? his : (his + 1 + Math.floor(chance(w) * 2)) % 3;
    signal(w, lane, false);
    // Towards the end there are two at once, and one lane is left.
    if (o.signals > 4) signal(w, (lane + 1 + Math.floor(chance(w) * 2)) % 3, false);
    o.next = o.signals < 3 ? RUN.arms.run[0] : RUN.arms.run[1];
  } else if (o.next <= 0 && fight !== null) {
    const foe = w.foes.find((one) => !isAloft(one));
    signal(w, foe && o.signals % 2 ? laneOf(foe.x) : his, false);
    o.next = RUN.arms.fight;
  } else if (boss !== null && passes((boss - RUN.high.from) % RUN.high.every, dt, 0.05) && boss > RUN.high.from) signal(w, Math.floor(chance(w) * 3), true);
}

/** Whoever hits the Conductor hard sees him go, and come out of another door; but not before he has thrown something from this one. */
function duels(w: Train): void {
  const { health, leaves: enough, flees } = RUN.duels;
  for (const foe of w.foes as Foe<{ done: number; hurtAt?: number }>[]) {
    if (foe.who !== "conductor") continue;
    const { own: his } = foe;
    if (his.hurtAt === undefined) his.hurtAt = foe.health = health[foe.beat] ?? foe.health;
    const lost = his.hurtAt - foe.health;
    if (foe.mood !== "chase" || lost < enough || (his.done < 1 && (foe.beat !== "hatches" || lost < flees))) continue;
    his.hurtAt = foe.health;
    his.done = Math.max(his.done, 2);
  }
}

// ---------- Hatches, the gap, the tunnel ----------

const nearestHatch = (at: Spot): Spot => HATCHES.reduce((a, b) => (flatGap(a, at) <= flatGap(b, at) ? a : b));
const leaves = ({ mood, own: his }: Foe<{ leaves?: boolean }>): boolean => mood === "rest" && his.leaves === true;
/** Through which hatch he goes: the nearest one whose lid does not stand between. */
function wayDown(foe: Foe): Spot {
  const free = HATCHES.filter(({ z }) => foe.z < z + LID.ahead - 0.4);
  return free.length ? free.reduce((a, b) => (flatGap(a, foe) <= flatGap(b, foe) ? a : b)) : nearestHatch(foe);
}
function hatches(w: Train, dt: number): void {
  const { lids } = w.own;
  for (const foe of w.part === 2 ? (w.foes as Foe<{ leaves?: boolean; door?: number }>[]) : []) {
    if (foe.who !== "conductor") continue;
    // He keeps to the hatch he came from: beyond its lid there would be no way back into it.
    const post = HATCHES[foe.own.door ?? -1];
    if (post && foe.mood !== "held" && foe.z > post.z + 0.15) foe.kz = Math.min(foe.kz, -6 * (foe.z - post.z - 0.15));
    if (!leaves(foe)) continue;
    // He goes through a hatch, and not through the roof.
    const to = wayDown(foe);
    const [far, way] = [flatGap(foe, to), headingTo(foe, to)];
    const speed = Math.min(6, far / 0.12);
    [foe.kx, foe.kz] = [Math.sin(way) * speed, Math.cos(way) * speed];
  }
  HATCHES.forEach((hatch, i) => {
    const used = w.part === 2 && w.foes.some((foe) => foe.who === "conductor" && (foe.mood === "rise" ? nearestHatch(foe) : leaves(foe) ? wayDown(foe) : null) === hatch);
    const was = lids[i]!;
    lids[i] = clamp(was + (used ? dt / 0.25 : -dt / 0.5), 0, 1);
    if (was === 0 && used) own(w, "hatch opens", hatch);
    if (was > 0 && lids[i] === 0) own(w, "hatch shuts", hatch);
    // A lid that stands is as good as a wall, for him and for the tickets.
    if (lids[i]! > 0.6) w.off.delete(`lid ${i}`);
    else w.off.add(`lid ${i}`);
  });
}
const swayAt = (t: number): number => RUN.sway.wide * Math.sin((t / RUN.sway.period) * Math.PI * 2);
function sways(w: Train): void {
  w.movers["brake van"]!.now.x = swayAt(w.dream);
  const { lines, middle, lands, left } = RUN.sway;
  const [lined, landed] = [w.own.lined, w.own.lands];
  // Only on its way to the right: so there is always time to find his feet on it before it swings to the left.
  // Not in the first moment: he should have seen it swing once.
  w.own.lined = (running(w, "gap") ?? 9) > RUN.sway.shows && Math.abs(swayAt(w.dream + lines)) < middle && swayAt(w.dream + lines) < swayAt(w.dream + lines - 0.1);
  w.own.lands = swayAt(w.dream + lands) > left;
  if (w.part !== 2 || !wasDone(w, "hatches")) return;
  if (w.own.lined && !lined && w.hero.z < CARS.brake[0]) own(w, "lined up", { x: 0, y: ROOF, z: CARS.brake[0] });
  if (w.own.lands && !landed && w.hero.z > CARS.brake[0] - 1) own(w, "lined up", { x: 2, y: ROOF, z: CARS.diningRoof[0] });
}
function tunnel(w: Train, dt: number): void {
  const { from, lasts } = RUN.tunnel;
  const t = since(w, "tunnel") ?? Infinity;
  w.own.dark = t < from ? (Math.sin(t * 40) > 0.2 ? 0.35 : 0) : t < from + lasts ? 1 : clamp(1 - (t - from - lasts) / 0.6, 0, 1);
  if (passes(t, dt, from)) own(w, "tunnel", w.hero, 1.5);
  if (passes(t, dt, from + lasts)) own(w, "tunnel ends", w.hero);
}

// ---------- The curve ----------

/** Where a row lies along the train before a swing: from the third on, the points of the slanted rails are set by turns. */
const slantAt = (row: { z: number; slanted: boolean }, swing: number): number => row.z + (row.slanted && swing > RUN.curve.points && (swing - RUN.curve.points) % 2 ? SLIDES.slant : 0);
function curve(w: Train, dt: number): void {
  const { own: o, hero } = w;
  const t = running(w, "curve");
  const { first, every, warn, slides, lag, damage, hits, drift, shuts } = RUN.curve;
  const at = t === null || t < first ? null : (t - first) % every;
  const ends = warn + slides + lag * (SLIDES.rows.length - 1);
  // It rights itself when the fight is over, and tables stay where they are.
  const wish = at === null ? 0 : at < ends + 0.2 ? -o.side : 0;
  const leans = at !== null && at >= warn && at < ends ? 1 : at !== null && at < warn ? 0.6 : 0.3;
  o.lean += clamp(wish * leans - o.lean, -1.6 * dt, 1.6 * dt);
  // The door behind him falls shut as the floor leans: nobody waits outside for the end of the curve.
  if (t !== null && hero.z > shuts && w.off.has("stairs door")) {
    w.off.delete("stairs door");
    own(w, "door slams", { x: 0, y: 1, z: CARS.dining[0] }, 1.3);
  }
  if (at === null) {
    if (o.curved > 0) settle(w);
    return;
  }
  const to = -o.side as 1 | -1;
  if (at < dt) {
    own(w, "curve", { x: 0, y: 0, z: hero.z });
    SLIDES.rows.forEach((row, i) => {
      const [a, b] = [slantAt(row, o.swings), slantAt(row, o.swings + 1)];
      layZone(w, null, { x: 0, y: 0, z: (a + b) / 2 }, { kind: "slide", warn: warn + lag * i, lasts: slides, damage: 0, hw: SLIDES.out + 0.8, hd: row.hd + Math.abs(b - a) / 2 });
    });
  }
  const part = (seconds: number, i: number): number => clamp((seconds - warn - lag * i) / slides, 0, 1);
  if (at + dt < warn || at > ends) return;
  if (at < warn) {
    o.crushed = [];
    own(w, "tables slide", { x: 0, y: 0, z: hero.z }, 1.3);
  }
  o.curved = clamp((at + dt - warn) / (ends - warn), 0, 1);
  SLIDES.rows.forEach((row, i) => {
    const [was, now] = [part(at, i), part(at + dt, i)];
    if (now <= 0 || was >= 1) return;
    const x = to * SLIDES.out * (2 * smooth(0, 1, now) - 1);
    const [a, b] = [slantAt(row, o.swings), slantAt(row, o.swings + 1)];
    const z = a + (b - a) * smooth(0, 1, now);
    Object.assign(w.movers[row.name]!.now, { x, z });
    const meets = (body: Spot, r: number): boolean => body.y < 1 && Math.abs(body.x - x) < row.hw + r + 0.08 && Math.abs(body.z - z) < row.hd + r;
    if (now < 0.92 && !o.crushed.includes(-1) && meets(hero, 0.3) && hurt(w, damage, { x, y: 0.8, z })) {
      o.crushed.push(-1);
      hero.kx = to * 5;
      own(w, "crushed", hero);
    }
    for (const foe of [...w.foes]) {
      if (now >= 0.92 || o.crushed.includes(foe.id) || isAloft(foe) || foe.mood === "held" || !meets(foe, kindOf(foe).tune.radius)) continue;
      o.crushed.push(foe.id);
      own(w, "crushed", foe, 1.3);
      batter(w, foe, hits, [to, 0, 0]);
    }
    if (now >= 1) own(w, "tables stop", { x: to * 3, y: 0, z }, 0.5);
  });
  // Everything else that is not fixed drifts the same way.
  if (hero.on && hero.dodging === null && Math.abs(hero.kx) < drift) hero.kx = to * drift;
  for (const foe of w.foes) if (foe.who === "trunk" && !isAloft(foe) && Math.abs(foe.kx) < drift * 2.4) foe.kx = to * drift * 2.4;
  if (o.curved >= 1) settle(w);
}
function settle(w: Train): void {
  const { own: o } = w;
  o.side = o.side === 1 ? -1 : 1;
  o.curved = 0;
  o.swings++;
  for (const row of SLIDES.rows) Object.assign(w.movers[row.name]!.now, { x: o.side * SLIDES.out, z: slantAt(row, o.swings) });
}

// ---------- The goods wagon ----------

const boardAt = (i: number): Spot => ({ x: 0, y: 0, z: bayAt(i) });
function fallsAway(w: Train, dt: number): void {
  const { own: o, hero } = w;
  const { boards } = o;
  const quiet = running(w, "quiet");
  if (quiet !== null && quiet > RUN.quiet && w.s >= on(157.5)) w.flags.add("seen");
  if (since(w, "uncoupled") !== null && boards.gone < BOARDS.count) {
    const { from, every, holds, hurries } = RUN.boards;
    const pace = wasDone(w, "uncoupled") ? hurries : 1;
    boards.t += dt * pace;
    // He can only be set back on what still holds.
    hero.steady = { x: 0, y: 0, z: 166, yaw: Math.PI };
    while (boards.cracked < BOARDS.count && boards.t > from + every * boards.cracked) {
      const at = boardAt(boards.cracked++);
      own(w, "board cracks", at);
      layZone(w, null, at, { kind: "board", warn: holds / pace, lasts: 0.1, damage: 0, hw: HALF - 0.1, hd: BOARDS.long / 2 - 0.05 });
    }
    while (boards.gone < boards.cracked && boards.t > from + every * boards.gone + holds) {
      own(w, "board falls", boardAt(boards.gone));
      w.off.add(`board ${boards.gone++}`);
    }
    // Whoever has yet to come does so where there still is a floor, and not beside him; the Conductor has only doors that still stand.
    const edge = Math.min(BOARDS.from + BOARDS.long * (boards.cracked + 1) + 0.6, BOARDS.firm + 0.9);
    const { queue } = w.beats.uncoupled!;
    queue.forEach((one, i) => {
      if (one.z < edge) queue[i] = { ...one, z: edge, x: Math.hypot(one.x - hero.x, edge - hero.z) < 4 ? -Math.sign(hero.x || 1) * 3 : one.x };
    });
    for (const foe of w.foes as Foe<{ doors?: Spot[] }>[]) if (foe.who === "conductor") foe.own.doors = foe.own.doors!.map((at) => (at.z < edge ? { ...at, z: edge } : at));
  }
  // What still lay there to be picked up goes with the carriages, the boards, and at last the whole wagon.
  const lost = w.part > 4 && since(w, "stoker") !== null ? CARS.goods[1] : since(w, "uncoupled") !== null ? BOARDS.from + BOARDS.long * boards.gone : -Infinity;
  w.level.gifts!.forEach(({ z }, i) => void (z < lost && w.taken.add(i)));
  // With the last coupling gone, the wagon jumps the rails and goes over the side.
  const boss = since(w, "stoker");
  if (boss === null) return;
  const wagon = w.movers["goods wagon"]!;
  if (boss <= dt) own(w, "uncoupled", { x: 0, y: 0, z: CARS.goods[1] }, 1.5);
  if (wagon.now.y <= AWAY) return;
  const [over, down] = [Math.max(0, boss - 1.1), Math.max(0, boss - 1.7)];
  Object.assign(wagon.now, { x: 1.3 * over ** 2, y: -2.6 * down ** 2, z: -Math.min(1.1, 0.6 * boss) });
  if (wagon.now.y < -70) jump(w, "goods wagon", { y: AWAY });
}

/** The pin has to hold for its time, whoever still stands: then the door opens, and what is left of them goes with the wagon. */
function holdsPin(w: Train, dt: number): void {
  const t = running(w, "uncoupled");
  if (t === null) return;
  PIN.lamps.forEach((lamp, i) => void (passes(t - dt, dt, lamp) && own(w, i < PIN.lamps.length - 1 ? "pin holds" : "pin held", { x: 0, y: 2.7, z: CARS.goods[1] })));
  if (t < PIN.holds || w.flags.has("pin-held")) return;
  w.flags.add("pin-held");
  w.beats.uncoupled!.queue.length = 0;
  for (const foe of w.foes.filter(({ beat }) => beat === "uncoupled")) fell(w, foe, false, "away");
}

// ---------- The open tender ----------

function opens(w: Train, dt: number): void {
  const { own: o, hero } = w;
  const boss = w.foes.find(({ who }) => who === "stoker") as Foe<BossOwn> | undefined;
  if (o.opens === null) {
    if (running(w, "stoker") === null || !boss || boss.own.phase < 2) return;
    o.opens = 0;
    own(w, "walls crack", { x: 0, y: 1, z: hero.z }, 1.3);
    return;
  }
  const { falls } = RUN.opens;
  const { first, every, warns, lasts, push } = RUN.gusts;
  const was = o.opens;
  o.opens += dt;
  if (passes(was, dt, falls)) {
    for (const id of ["coal left", "coal right", "coal air"]) w.off.add(id);
    own(w, "walls fall", { x: 0, y: 0, z: hero.z }, 1.6);
  }
  if (w.won === null && was > first && passes((was - first) % every, dt, 0.02)) {
    o.gust = { way: chance(w) < 0.5 ? 1 : -1, t: 0 };
    own(w, "gust", { x: -o.gust.way * 5, y: 1.5, z: hero.z });
  }
  if (!o.gust) return;
  o.gust.t += dt;
  // It carries him a step or two, never over the edge: his feet keep to the plates.
  if (o.gust.t > warns && hero.on && hero.dodging === null && Math.abs(hero.kx) < push) hero.kx = o.gust.way * push;
  if (o.gust.t > warns + lasts) o.gust = null;
}

// ---------- What it is made of ----------

const floor = (x: number, z0: number, z1: number, hw: number, more: Partial<Floor> = {}): Floor => ({ shape: "box", x, z: (z0 + z1) / 2, hw, hd: (z1 - z0) / 2, y: 0, ...more }) as Floor;
const wall = (x: number, z: number, hw: number, hd: number, high: number, more: Partial<WallBox> = {}): Wall => ({ shape: "box", x, z, hw, hd, low: 0, high, ...more });
/** Side walls and a ceiling. */
const sides = ([z0, z1]: readonly [number, number], more: Partial<WallBox> = {}): Wall[] => [
  ...[-1, 1].map((side) => wall(side * (HALF + 0.1), (z0 + z1) / 2, 0.1, (z1 - z0) / 2, CEILING, more)), roof([z0, z1], more),
];
const roof = ([z0, z1]: readonly [number, number], more: Partial<WallBox> = {}): Wall => wall(0, (z0 + z1) / 2, HALF + 0.2, (z1 - z0) / 2, CEILING + 0.25, { low: CEILING, tag: "ceiling", ...more });
/** A wall across, with a doorway in the middle. */
const DOORWAY = 1.4;
const across = (z: number, more: Partial<WallBox> = {}): Wall[] => [
  ...[-1, 1].map((side) => wall(side * ((HALF + 0.2 + DOORWAY) / 2), z, (HALF + 0.2 - DOORWAY) / 2, 0.1, CEILING, more)), wall(0, z, DOORWAY, 0.1, CEILING, { low: 2.5, ...more }),
];
const door = (id: string, z: number, more: Partial<WallBox> = {}): Wall => wall(0, z, DOORWAY, 0.07, 2.5, { id, tag: "door", ...more });

const { van, passengers, stairsUp, sleeperBack, sleeperFront, brake, diningRoof, stairsDown, dining, goods, tender, mail } = CARS;
const [doorFrom, doorTo] = [VAN_DOOR.z - VAN_DOOR.half, VAN_DOOR.z + VAN_DOOR.half];
const onPlatform = { mover: "platform" } as const;
const onSlab = (z: number) => ({ id: `slab ${slabOf(z)}`, ...onPlatform });
const inGoods = { mover: "goods wagon" } as const;
/** A bay of the goods wagon goes with its floor. */
const inBay = (i: number | null) => (i === null ? inGoods : { id: `board ${i}`, ...inGoods });

const floors: Floor[] = [
  ...Array.from({ length: PLATFORM.count }, (_, i) => floor(PLATFORM.x, slabEnd(i), slabEnd(i + 1), PLATFORM.half, { id: `slab ${i}`, ...onPlatform, tag: "platform" })),
  floor(0, ...van, HALF), floor(0, van[1], passengers[0], DOORWAY, { tag: "gangway" }), floor(0, ...passengers, HALF),
  floor(0, ...stairsUp, 1.5, { rise: ROOF, tag: "stairs" }),
  floor(0, ...sleeperBack, HALF, { y: ROOF, tag: "roof" }), floor(0, sleeperBack[1], sleeperFront[0], 1.7, { y: ROOF, tag: "gangway" }), floor(0, ...sleeperFront, HALF, { y: ROOF, tag: "roof" }),
  floor(0, ...brake, 1.7, { y: ROOF, mover: "brake van", tag: "roof" }),
  floor((TORN.to + HALF) / 2, diningRoof[0], TORN.end, (HALF - TORN.to) / 2, { y: ROOF, tag: "roof" }), floor(0, TORN.end, diningRoof[1], HALF, { y: ROOF, tag: "roof" }),
  floor(PLANK.x, PLANK.from, PLANK.to, PLANK.half, { y: ROOF, tag: "plank" }), floor(0, ...stairsDown, 1.5, { y: ROOF, rise: -ROOF, tag: "stairs" }),
  floor(0, ...dining, HALF), floor(0, dining[1], goods[0], DOORWAY, { id: "last gangway", tag: "gangway" }),
  ...Array.from({ length: BOARDS.count }, (_, i) => floor(0, BOARDS.from + BOARDS.long * i, BOARDS.from + BOARDS.long * (i + 1), HALF, { id: `board ${i}`, ...inGoods, tag: "boards" })),
  floor(0, BOARDS.firm, goods[1], HALF, inGoods),
  floor(0, goods[1], tender[0], DOORWAY, { id: "coupling", tag: "gangway" }), floor(0, ...tender, 5),
];

const walls: Wall[] = [
  // On the platform: lamp posts, a bench, a cart of luggage nobody fetched, and the fence behind.
  ...ON_PLATFORM.posts.map((z): Wall => ({ shape: "post", x: -8.7, z, r: 0.14, low: 0, high: 3.6, ...onSlab(z), tag: "lamp post" })),
  ...ON_PLATFORM.benches.map((z) => wall(-8.5, z, 0.35, 1, 0.9, { ...onSlab(z), tag: "bench" })),
  ...ON_PLATFORM.carts.map(([x, z], i) => wall(x, z, i ? 0.6 : 0.5, 0.9, 1.2, { ...onSlab(z), tag: "cart" })),
  // The mail car behind the van has no door for him.
  wall(0, (mail[0] + mail[1]) / 2, HALF + 0.2, (mail[1] - mail[0]) / 2, CEILING + 0.25, { tag: "mail car" }),
  // The luggage van.
  wall(HALF + 0.1, (van[0] + van[1]) / 2, 0.1, (van[1] - van[0]) / 2, CEILING), wall(-HALF - 0.1, (van[0] + doorFrom) / 2, 0.1, (doorFrom - van[0]) / 2, CEILING),
  wall(-HALF - 0.1, (doorTo + van[1]) / 2, 0.1, (van[1] - doorTo) / 2, CEILING), wall(-HALF - 0.1, VAN_DOOR.z, 0.1, VAN_DOOR.half, CEILING, { low: 2.7 }), roof(van),
  wall(0, van[0], HALF, 0.1, CEILING), ...across(van[1]), door("van door", van[1]),
  ...DECOYS.map(([x, z, turn]) => wall(x, z, 0.5, 0.32, 0.95, { turn, tag: "trunk" })),
  // Racks above everybody's head: they stop a ball and the camera, but nobody's feet.
  ...[[HALF - 0.26, 13.4, 5.6], [HALF - 0.26, 21, 6.4], [0.26 - HALF, 13, 4.6], [0.26 - HALF, 22, 4.8]].map(([x, z, long]) => wall(x!, z!, 0.26, long! / 2, 2.85, { low: 2.34, tag: "rack" })),
  ...[-1, 1].map((side) => wall(side * (HALF - 0.26), (passengers[0] + passengers[1]) / 2, 0.26, (passengers[1] - passengers[0]) / 2 - 0.6, 3, { low: 2.62, tag: "rack" })),
  // Benches back to back: a seat stops his feet, a back stops tickets.
  ...sides(passengers), ...across(passengers[0]), ...across(passengers[1]), door("carriage door", passengers[1]),
  ...BENCHES.at.flatMap(([x, z]) => [wall(x, z, BENCHES.half, BENCHES.seat.hd, BENCHES.seat.high, { tag: "seat" }), wall(x, z, BENCHES.half, BENCHES.back.hd, BENCHES.back.high, { tag: "bench" })]),
  // The roofs: lids of the hatches, and the gantries that pass on both sides.
  ...HATCHES.map(({ x, z }, i) => wall(x, z + LID.ahead, LID.half, LID.thick, ROOF + LID.high, { low: ROOF, id: `lid ${i}`, tag: "lid" })),
  ...LANES.flatMap(({ name, x }) => [`arm ${name} 0`, `arm ${name} 1`, `high arm ${name}`].flatMap((mover) => {
    const [base, tip] = mover.startsWith("high") ? [-8, 4.6] : [-8, ARM.high + 0.15];
    const side = x < 0 ? -1 : 1;
    const middle = (6.4 * side + x) / 2;
    return [
      { shape: "post", x: 6.4 * side, z: 0, r: 0.16, low: base, high: tip + 1.2, see: true, mover, tag: "mast" } as const,
      wall(middle, 0, Math.abs(6.4 * side - x) / 2 + ARM.half / 2, 0.08, tip + 0.15, { low: tip, see: true, mover, tag: "arm" }),
    ];
  })),
  // The dining carriage. What slides is carried by its own mover and has its middle there.
  wall(0, sleeperBack[0] + 0.2, HALF, 0.1, ROOF - 0.3), ...sides(dining), ...across(dining[0]), ...across(dining[1]), door("dining door", dining[1]), door("stairs door", dining[0]),
  ...SLIDES.rows.map(({ name, hw, hd, high }) => wall(0, 0, hw, hd, high, { mover: name, tag: name.split(" ")[0]! })),
  ...[-1, 1].flatMap((side) => FIXED.at.map((z) => wall(side * FIXED.x, z, FIXED.hw, FIXED.hd, FIXED.high, { tag: "fixed table" }))),
  ...[-1, 1].map((side) => wall(side * 2.78, dining[1] - 0.34, 1.14, 0.25, 0.95, { tag: "sideboard" })),
  // The goods wagon, bay by bay, with wide open doors on both sides. In front it holds.
  ...Array.from({ length: BOARDS.count }, (_, i) => {
    const [z0, z1] = [BOARDS.from + BOARDS.long * i, BOARDS.from + BOARDS.long * (i + 1)];
    const isOpen = i >= BOARDS.open[0] && i <= BOARDS.open[1];
    return isOpen ? [roof([z0, z1], inBay(i))] : sides([z0, z1], inBay(i));
  }).flat(),
  ...sides([BOARDS.firm, goods[1]], inGoods), ...across(goods[0], inBay(0)), ...across(goods[1], inGoods), door("goods door", goods[1], inGoods),
  ...GOODS.crates.map(({ x, z, hw, hd, high, bay }) => wall(x, z, hw, hd, high, { ...inBay(bay), tag: "crate" })),
  wall(GOODS.bale.x, GOODS.bale.z, GOODS.bale.hw, GOODS.bale.hd, GOODS.bale.high, { ...inBay(GOODS.bale.bay), tag: "bale" }),
  ...[-1, 1].map((side) => wall(side * (HALF - 0.24), 166, 0.24, 1.3, 2.75, { low: 2.26, ...inGoods, tag: "rack" })),
  // The tender: coal along both sides, heaps to hide behind, and the back of the engine.
  ...[-1, 1].map((side) => wall(side * ((COAL.side + 5.1) / 2), (tender[0] + tender[1]) / 2, (5.1 - COAL.side) / 2, 11, COAL.sideHigh, { id: side > 0 ? "coal left" : "coal right", tag: "coal" })),
  // Over the coal nothing is drawn: it keeps the camera on his side of it.
  ...[-1, 1].map((side) => wall(side * 5.2, 178.5, 0.1, 13, 5, { low: COAL.sideHigh, id: "coal air", tag: "rack" })),
  ...COAL.heaps.map(([x, z]): Wall => ({ shape: "post", x, z, r: COAL.r, low: 0, high: COAL.high, tag: "coal" })),
  wall(0, tender[1] + 0.1, 5.1, 0.1, 4.2, { tag: "engine" }),
];

const path: Spot[] = [
  { x: PLATFORM.x, y: 0, z: 0 }, { x: PLATFORM.x, y: 0, z: VAN_DOOR.z }, { x: -1.2, y: 0, z: VAN_DOOR.z }, { x: 0, y: 0, z: VAN_DOOR.z + 2.4 }, { x: 0, y: 0, z: stairsUp[0] }, { x: 0, y: ROOF, z: stairsUp[1] },
  { x: 0, y: ROOF, z: stairsDown[0] }, { x: 0, y: 0, z: stairsDown[1] }, { x: 0, y: 0, z: 188 },
];
/** Metres along the way of a place on the train. */
const on = (z: number, y = 0): number => alongPath({ path } as unknown as Level, { x: 0, y, z });

const movers: Record<string, Pose> = {
  platform: { x: 0, y: 0, z: 0, turn: 0 }, "brake van": { x: 0, y: 0, z: 0, turn: 0 }, "goods wagon": { x: 0, y: 0, z: 0, turn: 0 },
  ...Object.fromEntries(LANES.flatMap(({ name }) => [`arm ${name} 0`, `arm ${name} 1`, `high arm ${name}`]).map((name) => [name, { x: 0, y: AWAY, z: 0, turn: 0 }])),
  ...Object.fromEntries(SLIDES.rows.map(({ name, z }) => [name, { x: SLIDES.out, y: 0, z, turn: 0 }])),
};

export const train: Level<TrainOwn> = {
  name: "train",
  title: "The Night Train",
  about: "It never stops. Go forward, and meet whoever drives it.",
  parts: [
    { name: "Platform", at: 0, line: "The last train is already leaving." },
    { name: "Passenger carriage", at: on(passengers[0] + 0.4), line: "All seats are free tonight." },
    { name: "Roof run", at: on(stairsUp[1] + 0.6, ROOF), line: "The way forward is over the top." },
    { name: "Dining carriage", at: on(diningRoof[0] + 0.8, ROOF), line: "Somebody has laid the tables." },
    { name: "Goods wagon", at: on(goods[0] + 0.4), line: "Fresh air, for a moment." },
    { name: "Engine", at: on(tender[0] + 0.5), line: "He has never once slowed down." },
  ],
  path,
  floors,
  walls,
  movers,
  off: ["gap", "stairs door", ...HATCHES.map((_, i) => `lid ${i}`)],
  leaps: [
    { id: "van", from: { x: -5, y: 0, z: VAN_DOOR.z }, to: { x: -1.8, y: 0, z: VAN_DOOR.z }, wide: 1.2, high: 0.4 },
    { id: "gap", from: { x: 0, y: ROOF, z: sleeperFront[1] - 0.6 }, to: { x: 0, y: ROOF, z: brake[0] + 0.6 }, wide: 3.6, lasts: 0.75 },
    // Only from where the whole side of the roof lies before him: anywhere else the edge of the van holds him.
    { from: { x: 2, y: ROOF, z: brake[1] - 0.4 }, to: { x: (TORN.to + HALF) / 2, y: ROOF, z: diningRoof[0] + 0.9 }, wide: 1.4, lasts: 0.75 },
  ],
  gifts: [
    { what: "star", x: 3, y: 0, z: 35.5 }, { what: "star", x: 2.6, y: ROOF, z: 74 }, { what: "star", x: PLANK.x, y: ROOF, z: PLANK.to - 0.6 }, { what: "heart", x: -3, y: 0, z: 142.7 }, { what: "heart", x: 3.2, y: 0, z: 152 }, { what: "heart", x: -2.7, y: 0, z: 165.9 },
  ],
  meeting,
  beats: [
    { id: "platform", part: 0, at: 0, idea: "The train will not wait: along a platform that crumbles behind him, into the last open door.", says: "It does not wait for anybody.", until: { flag: "aboard" } },
    { id: "luggage", part: 0, at: 9, idea: "Left luggage: among trunks that stand about, one opens its lid.", comes: [{ who: "trunk", x: -1.5, y: 0, z: 22.6, heading: Math.PI, own: { placed: true } }], then: { removes: ["van door"] } },
    {
      id: "tickets", part: 1, at: on(28), idea: "Tickets, please: a narrow aisle, tickets along it, and benches as cover.", says: "Tickets, please.",
      comes: [{ who: "conductor", x: 0, y: 0, z: 43, heading: Math.PI, own: { doors: [{ x: 0, y: 0, z: 43 }, { x: 0, y: 0, z: 46 }, { x: 0, y: 0, z: 49.2 }, { x: 0, y: 0, z: 39.6 }, { x: 0, y: 0, z: 53 }] } }],
    },
    {
      id: "tunnel", part: 1, at: on(38), after: "tickets", idea: "Tunnel: the lights go out for six seconds, and only what glows can be seen.", says: "Tunnel!",
      comes: [{ who: "trunk", x: 2.9, y: 0, z: 49.6, heading: -Math.PI / 2, after: 1.1, own: { placed: true, wakes: 7 } }, { who: "trunk", x: -2.9, y: 0, z: 48.8, heading: Math.PI / 2, after: 5, own: { placed: true, awake: true } }, { who: "intruder", x: 0, y: 0, z: 53, after: 2.4 }], then: { removes: ["carriage door"] },
    },
    { id: "arms", part: 2, at: on(stairsUp[1] + 0.2, ROOF), idea: "Signal arms: they sweep one of three lanes, and a red light shows which.", says: "Red light: another lane.", until: { reach: on(sleeperFront[0], ROOF) } },
    {
      id: "hatches", part: 2, after: "arms", at: on(sleeperFront[0] + 0.5, ROOF), idea: "Hatch to hatch: the Conductor comes out where he will, and the arms hit him too.", says: "The signals ask nobody for a ticket.",
      comes: [{ who: "conductor", ...HATCHES[2]!, heading: Math.PI, own: { doors: HATCHES, hatch: true } }], then: { adds: ["gap"] },
    },
    { id: "gap", part: 2, after: "hatches", idea: "Two gaps out of step: onto the brake van when it swings through the middle, and off it when it swings to the left.", says: "Two leaps. Wait for the gold lamp, both times.", until: { reach: on(diningRoof[0] + 0.5, ROOF) } },
    {
      id: "curve", part: 3, at: on(122, ROOF * 0.27), idea: "The curve: whatever is loose slides across every five seconds, and crushes.", says: "Hold on to something that does not move.",
      comes: [
        { who: "trunk", x: 2.4, y: 0, z: 136.3, heading: -2.2, own: { placed: true } }, { who: "trunk", x: -2.4, y: 0, z: 139.6, after: 5, own: { awake: true } },
        { who: "conductor", x: 0, y: 0, z: 142.6, after: 9, left: 1, own: { doors: [{ x: 0, y: 0, z: 126.7 }, { x: 2.4, y: 0, z: 130 }, { x: -2.4, y: 0, z: 136.4 }, { x: 0, y: 0, z: 142.6 }] } },
      ],
      then: { removes: ["dining door"] },
    },
    { id: "quiet", part: 4, at: on(goods[0] + 0.4), idea: "Quiet: doors open on both sides, the river and the town below.", until: { flag: "seen" } },
    {
      id: "uncoupled", part: 4, after: "quiet", at: on(160), idea: "The wagon is uncoupled: its floor falls away board by board while he holds the forward door.", says: "Hold the front door until its three lamps are lit.",
      comes: [
        { who: "trunk", x: 0, y: 0, z: 152.5, own: { awake: true } }, { who: "teeth", x: -2.6, y: 0, z: 155, after: 2.8 }, { who: "teeth", x: 2.6, y: 0, z: 155.5, after: 3.4 },
        { who: "conductor", x: 0, y: 0, z: 158, after: 8, own: { doors: [{ x: -3, y: 0, z: 159 }, { x: 3, y: 0, z: 160.5 }, { x: 0, y: 0, z: 162 }, { x: 1.8, y: 0, z: 166.6 }, { x: -1.4, y: 0, z: 166.6 }] } }, { who: "trunk", x: -2.4, y: 0, z: 159.4, after: 13, own: { awake: true } },
      ],
      until: { flag: "pin-held" }, first: { removes: ["last gangway"] }, then: { removes: ["goods door"] },
    },
    { id: "stoker", part: 5, at: on(172.5), idea: "The Stoker, on the tender; signals pass over it that hit only whoever is tall.", says: "Mind your head. He will not.", comes: [{ who: "stoker", x: 0, y: 0, z: 186.5, heading: Math.PI }], first: { removes: ["coupling"] } },
  ],
  rules: {
    create(w) {
      const later = w.part > 0;
      if (later) {
        for (let i = 0; i < PLATFORM.count; i++) w.off.add(`slab ${i}`);
        jump(w, "platform", { y: AWAY });
      }
      if (w.part > 4) for (let i = 0; i < BOARDS.count; i++) w.off.add(`board ${i}`);
      return {
        speed: later ? RUN.full : RUN.first, rolled: 0, dark: 0, lean: 0, arms: [], next: 0.2, signals: 0, lids: HATCHES.map(() => 0), lined: false, lands: false, opens: null, gust: null,
        cracked: later ? PLATFORM.count : 0, gone: later ? PLATFORM.count : 0, ahead: { cracked: 0, gone: 0 }, boards: w.part > 4 ? { cracked: BOARDS.count, gone: BOARDS.count, t: 0 } : { cracked: 0, gone: 0, t: 0 }, side: 1, curved: 0, swings: 0, crushed: [], clocks: {},
      };
    },
    step(w, dt) {
      w.own.rolled += w.own.speed * dt;
      for (const { id, part } of w.level.beats) if (part >= w.part - 1 && w.beats[id]!.begun !== null && (id in w.own.clocks || w.beats[id]!.done === null)) w.own.clocks[id] = (w.own.clocks[id] ?? 0) + dt;
      rollOut(w, dt);
      tunnel(w, dt);
      signals(w, dt);
      sweep(w, dt);
      duels(w);
      hatches(w, dt);
      sways(w);
      curve(w, dt);
      fallsAway(w, dt);
      holdsPin(w, dt);
      opens(w, dt);
      // Up on the roofs the wind stands against whoever goes forward.
      if (w.part === 2 && w.hero.y > ROOF - 0.6 && w.hero.vz > 0.4) w.hero.slowed = Math.min(w.hero.slowed, RUN.wind);
    },
  },
  pilot,
};

/** What a person does here besides walking on and fighting: he leaves a red lane, steps between the rows, waits for the lamp, keeps off cracked boards. */
function pilot(w: Train, draft: Orders): Orders {
  const { hero, own: o } = w;
  const go = (x: number, z: number): Orders => {
    const d = Math.atan2(x, z) - draft.yaw;
    return { ...draft, aim: false, dodge: false, ahead: Math.cos(d), right: -Math.sin(d) };
  };
  // From the platform it takes what stands in the van for luggage, as anybody would.
  if (w.part === 0 && !w.flags.has("aboard") && w.foes.length) {
    const next = pathAt(w.level, w.s + 3);
    return { ...go(next.x - hero.x, next.z - hero.z), fire: false };
  }
  if (hero.y > ROOF - 0.6) {
    const red = o.arms.filter((arm) => !arm.high && arm.t > 0.3 && eta(w, arm, hero.z) > -0.05 && Math.abs(hero.x - LANES[arm.lane]!.x) < ARM.half + 0.3);
    if (red.length > 0 && hero.z < sleeperFront[1]) {
      const free = LANES.filter((_, i) => !o.arms.some((arm) => !arm.high && arm.lane === i && eta(w, arm, hero.z) > -0.05)).sort((a, b) => Math.abs(a.x - hero.x) - Math.abs(b.x - hero.x))[0];
      if (free) return go(Math.sign(free.x - hero.x), 0.5);
    }
    if (hero.z > sleeperFront[1] - 2 && hero.z < sleeperFront[1] && hero.on && wasDone(w, "hatches") && !o.lined) return { ...draft, ahead: 0, right: 0, dodge: false };
    // On the van it waits as well, until the whole side of the roof lies before it.
    if (hero.z > brake[0] + 0.9 && hero.z < brake[1] && hero.on) return o.lands ? go(0.2 * (w.movers["brake van"]!.now.x - hero.x), 1) : { ...draft, ahead: 0, right: 0, dodge: false };
  }
  const row = w.zones.find(({ kind, z, hd = 0 }) => kind === "slide" && Math.abs(hero.z - z) < hd + 0.45);
  if (row) return go(0, hero.z >= row.z || row.z < SLIDES.rows[1].z - 1 ? 1 : -1);
  // In the van it would look for its way on the platform, which is gone.
  if (w.part === 0 && w.flags.has("aboard") && wasDone(w, "luggage") && hero.z < 23) return Math.abs(hero.x) > 0.6 ? go(-Math.sign(hero.x), hero.z < 11.4 ? 0 : 0.4) : go(0, 1);
  // It stops at the open door, as anybody would: first at the heart if it needs one, then for the view.
  const quiet = running(w, "quiet");
  if (quiet !== null && hero.z > 151 && hero.z < 156) {
    const looks = quiet < RUN.quiet - 0.4;
    const turn = turnTo(hero.yaw, looks ? 1.15 : draft.yaw);
    const yaw = hero.yaw + clamp(turn, -2.6 * STEP, 2.6 * STEP);
    if (looks || Math.abs(turn) > 0.1) return { ...draft, yaw, pitch: 0.06, ahead: looks && hero.x < 2.7 ? 1 : 0, right: 0, aim: false, fire: false };
  }
  // The view was seen; now on, and not back to where it has been.
  if (w.part === 4 && (since(w, "quiet") ?? 0) > RUN.quiet && since(w, "uncoupled") === null) return go(-0.4 * hero.x, 1.5);
  // While nobody is to be seen it looks at the floor that falls, not at the door that is shut.
  if (running(w, "uncoupled") !== null && Math.cos(draft.yaw) > 0.2 && w.foes.every(({ z }) => z < hero.z) && hero.z > BOARDS.firm + 0.6) return { ...draft, yaw: hero.yaw + clamp(turnTo(hero.yaw, Math.PI), -4 * STEP, 4 * STEP), pitch: 0.1, ahead: 0, right: 0, aim: false, fire: false };
  // Behind a heap of coal it goes on looking for him, and does not turn its back on him.
  const stoker = w.foes.find(({ who }) => who === "stoker");
  if (stoker && Math.cos(draft.yaw - headingTo(hero, stoker)) < 0.6) {
    const yaw = hero.yaw + clamp(turnTo(hero.yaw, headingTo(hero, stoker)), -5 * STEP, 5 * STEP);
    const d = Math.atan2(-hero.x, stoker.z - hero.z) - yaw;
    return { ...draft, yaw, aim: false, fire: false, ahead: Math.cos(d), right: -Math.sin(d) };
  }
  // Nobody runs past the Stoker while he climbs out of the floor.
  if (hero.z > 176 && stoker?.mood === "rise") return { ...draft, ahead: 0, right: 0, dodge: false };
  if (running(w, "uncoupled") !== null && hero.z < Math.min(BOARDS.firm + 0.5, BOARDS.from + BOARDS.long * o.boards.cracked + 2.5)) return go(0, 1);
  return draft;
}
