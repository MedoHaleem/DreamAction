import { BROKEN, kindOf } from "../bars";
import { type BossOwn, press } from "../boss";
import { fell } from "../blows";
import { isAloft } from "../hits";
import { chance, clamp, flatGap, type Foe, headingTo, hurt, isSafe, layZone, passes, smooth, type Spot } from "../world";
import { AWAY, batter, jump, own, RUN, running, since, type Arm, type Train, wasDone } from "./train-kit";
import { onWay, OPEN_WAGON, TWIN } from "./train-line";
import { ARM, bayAt, BOARDS, CARS, HALF, HATCHES, LANES, LID, PIN, PLATFORM, ROOF, SLIDES, VAN_DOOR } from "./train-plan";

/** What his own train does: the platform, signal arms, hatches, the brake van, the tunnel, the curve, the goods wagon, the open tender. */

// ---------- The platform ----------

const slabEnd = (i: number): number => PLATFORM.from + PLATFORM.slab * i;
export function rollOut(w: Train, dt: number): void {
  const { own: o, hero } = w;
  const aboard = w.flags.has("aboard");
  const most = aboard ? RUN.full : RUN.beside;
  if (since(w, "platform") === null) return;
  if (o.brake === null) o.speed = Math.min(most, o.speed + (aboard ? RUN.away : RUN.gathers) * dt);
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
export const eta = (w: Train, arm: Arm, z: number): number => (arm.z - z) / w.own.speed;

/** A light goes red over one lane, and its arm is on its way: it reaches him in so many seconds. */
function signal(w: Train, lane: number, high: boolean, floor: number = ROOF): void {
  const { own: o, hero } = w;
  const names = high ? [`high arm ${LANES[lane]!.name}`] : [0, 1].map((i) => `arm ${LANES[lane]!.name} ${i}`);
  const mover = names.find((name) => !o.arms.some((arm) => arm.mover === name));
  if (mover === undefined) return;
  const ahead = high ? RUN.high.ahead : RUN.arms.ahead;
  const [z, y] = [hero.z + ahead * o.speed, high ? 0 : floor];
  o.arms.push({ mover, lane, y, z, high, t: 0 });
  o.signals++;
  jump(w, mover, { x: 0, y, z });
  own(w, high ? "high signal" : "signal", { x: LANES[lane]!.x, y: y + ARM.high, z });
  if (high) return;
  // The strip on the roof only warns; the arm itself hurts.
  const [first, last] = floor === ROOF ? [CARS.sleeperBack[0], CARS.sleeperFront[1]] : OPEN_WAGON;
  const [from, to] = [Math.max(first, hero.z - 3), Math.min(last, hero.z + 11)];
  layZone(w, null, { x: LANES[lane]!.x, y: floor, z: (from + to) / 2 }, { kind: "signal", warn: ahead, lasts: 0.2, damage: 0, hw: ARM.half, hd: (to - from) / 2 });
}
export function sweep(w: Train, dt: number): void {
  const { own: o, hero } = w;
  for (const arm of o.arms) {
    const was = arm.z;
    arm.t += dt;
    arm.z -= o.speed * dt;
    w.movers[arm.mover]!.now.z = arm.z;
    const { x } = LANES[arm.lane]!;
    const met = (body: Spot, r: number): boolean => was >= body.z && arm.z < body.z && Math.abs(body.x - x) < ARM.half + r;
    if (!arm.high && met(hero, 0.15) && hero.y > arm.y - 0.9 && hero.y < arm.y + ARM.high && !isSafe(hero)) {
      hurt(w, RUN.arms.damage, { x: hero.x, y: hero.y + 1.4, z: hero.z + 1 }, 6);
      own(w, "arm hits", hero);
    }
    for (const foe of [...w.foes]) {
      const { tune } = kindOf(foe);
      if (isAloft(foe) || foe.mood === "held" || !met(foe, tune.radius * (arm.high ? 0.9 : 0.6))) continue;
      const [low, high] = arm.high ? ARM.tall : [arm.y + ARM.low, arm.y + ARM.high];
      if (foe.y + tune.tall < low || foe.y > high) continue;
      own(w, "arm hits", { x: foe.x, y: Math.min(high, foe.y + tune.tall * 0.8), z: foe.z }, 1.4);
      if (arm.high && kindOf(foe).boss) press(w, foe as Foe<BossOwn>, RUN.high.hits, RUN.high.dazes);
      else batter(w, foe, RUN.arms.hits, [0, 0, -1]);
    }
  }
  for (const arm of o.arms) if (arm.z < hero.z - 45) jump(w, arm.mover, { y: AWAY });
  o.arms = o.arms.filter((arm) => arm.z >= hero.z - 45);
}
export function signals(w: Train, dt: number): void {
  const { own: o, hero } = w;
  o.next -= dt;
  const his = laneOf(hero.x);
  const run = running(w, "arms");
  const fight = running(w, "hatches");
  const boss = running(w, "stoker") ?? running(w, "stoker-second");
  const station = running(w, "station");
  if (station !== null && station > RUN.station.first && station < RUN.station.lasts - RUN.arms.ahead && o.next <= 0) {
    const lane = o.signals % 3 === 2 ? Math.floor(chance(w) * 3) : his;
    signal(w, lane, false, 0);
    if (station > RUN.station.lasts * 0.4) signal(w, (lane + 1 + Math.floor(chance(w) * 2)) % 3, false, 0);
    o.next = RUN.station.every;
  }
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
  } else if (boss !== null && w.meet === null && passes((boss - RUN.high.from) % RUN.high.every, dt, 0.05) && boss > RUN.high.from) signal(w, Math.floor(chance(w) * 3), true);
}

/** Whoever hits the Conductor hard sees him go, and come out of another door; but not before he has thrown something from this one. */
export function duels(w: Train): void {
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
export function hatches(w: Train, dt: number): void {
  const { lids } = w.own;
  const climbers = (w.foes as Foe<{ leaves?: boolean; door?: number; hatch?: boolean }>[]).filter((foe) => foe.who === "conductor" && foe.own.hatch);
  for (const foe of climbers) {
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
    const used = climbers.some((foe) => (foe.mood === "rise" ? nearestHatch(foe) : leaves(foe) ? wayDown(foe) : null) === hatch);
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
export function sways(w: Train): void {
  // From the moment the other train has it on its hook it hangs beside that one, until that lets go.
  const [robbed, gap] = [w.beats.robbed!, w.beats.gap!];
  const hooked = robbed.begun === null ? 0 : gap.begun === null ? smooth(RUN.robbed.takes, RUN.robbed.takes + 1.6, since(w, "robbed") ?? 99) : 1 - smooth(0.4, 2.4, since(w, "gap") ?? 99);
  w.movers["brake van"]!.now.x = swayAt(w.dream) * (1 - hooked) + TWIN.x * hooked;
  const { lines, middle, lands, left } = RUN.sway;
  const [lined, landed] = [w.own.lined, w.own.lands];
  // Only on its way to the right: so there is always time to find his feet on it before it swings to the left.
  // Not in the first moment: he should have seen it swing once.
  w.own.lined = (running(w, "gap") ?? 0) > RUN.sway.shows && Math.abs(swayAt(w.dream + lines)) < middle && swayAt(w.dream + lines) < swayAt(w.dream + lines - 0.1);
  w.own.lands = swayAt(w.dream + lands) > left;
  if (running(w, "gap") === null) return;
  if (w.own.lined && !lined && w.hero.z < CARS.brake[0]) own(w, "lined up", { x: 0, y: ROOF, z: CARS.brake[0] });
  if (w.own.lands && !landed && w.hero.z > CARS.brake[0] - 1) own(w, "lined up", { x: 2, y: ROOF, z: CARS.diningRoof[0] });
}
export function tunnel(w: Train, dt: number): void {
  const { from, lasts } = RUN.tunnel;
  const t = since(w, "tunnel") ?? Infinity;
  w.own.dark = t < from ? (Math.sin(t * 40) > 0.2 ? 0.35 : 0) : t < from + lasts ? 1 : clamp(1 - (t - from - lasts) / 0.6, 0, 1);
  if (passes(t, dt, from)) own(w, "tunnel", w.hero, 1.5);
  if (passes(t, dt, from + lasts)) own(w, "tunnel ends", w.hero);
}

// ---------- The curve ----------

/** Where a row lies along the train before a swing: from the third on, the points of the slanted rails are set by turns. */
const slantAt = (row: { z: number; slanted: boolean }, swing: number): number => row.z + (row.slanted && swing > RUN.curve.points && (swing - RUN.curve.points) % 2 ? SLIDES.slant : 0);
export function curve(w: Train, dt: number): void {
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
    if (t === null) makesWay(w, dt);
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
/** After the last swing nothing comes to fetch the table that stands before his corner: it rolls on towards the middle until he can pass. */
function makesWay(w: Train, dt: number): void {
  const { own: o, hero } = w;
  if (hero.y > 1 || hero.x * o.side < SLIDES.out) return;
  for (const row of SLIDES.rows) {
    const { now } = w.movers[row.name]!;
    if (Math.abs(hero.z - now.z) < SLIDES.pocket) now.x = o.side * Math.max(SLIDES.out - SLIDES.gives, now.x * o.side - dt);
  }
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
export function fallsAway(w: Train, dt: number): void {
  const { own: o, hero } = w;
  const { boards } = o;
  const quiet = running(w, "quiet");
  if (quiet !== null && quiet > RUN.quiet && w.s >= onWay("dine", 157.5)) w.flags.add("seen");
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
  const lost = since(w, "station") !== null ? CARS.goods[1] : since(w, "uncoupled") !== null ? BOARDS.from + BOARDS.long * boards.gone : -Infinity;
  w.level.gifts!.forEach(({ x, z }, i) => void (Math.abs(x) < HALF && z > CARS.dining[0] && z < lost && w.taken.add(i)));
  // With the last coupling gone, the wagon jumps the rails and goes over the side.
  const loose = since(w, "station");
  if (loose === null) return;
  const wagon = w.movers["goods wagon"]!;
  if (loose <= dt) own(w, "uncoupled", { x: 0, y: 0, z: CARS.goods[1] }, 1.5);
  if (wagon.now.y <= AWAY) return;
  const [over, down] = [Math.max(0, loose - 1.1), Math.max(0, loose - 1.7)];
  Object.assign(wagon.now, { x: 1.3 * over ** 2, y: -2.6 * down ** 2, z: -Math.min(1.1, 0.6 * loose) });
  if (wagon.now.y < -70) jump(w, "goods wagon", { y: AWAY });
}

/** The pin has to hold for its time, whoever still stands: then the door opens, and what is left of them goes with the wagon. */
export function holdsPin(w: Train, dt: number): void {
  const t = running(w, "uncoupled");
  if (t === null) return;
  PIN.lamps.forEach((lamp, i) => void (passes(t - dt, dt, lamp) && own(w, i < PIN.lamps.length - 1 ? "pin holds" : "pin held", { x: 0, y: 2.7, z: CARS.goods[1] })));
  if (t < PIN.holds || w.flags.has("pin-held")) return;
  w.flags.add("pin-held");
  w.beats.uncoupled!.queue.length = 0;
  for (const foe of w.foes.filter(({ beat }) => beat === "uncoupled")) fell(w, foe, false, "away");
}

// ---------- The open tender ----------

export function opens(w: Train, dt: number): void {
  const { own: o, hero } = w;
  const boss = w.foes.find(({ who }) => who === "stoker") as Foe<BossOwn> | undefined;
  const secondStage = running(w, "stoker-second");
  const breaking = w.flags.has(BROKEN) || secondStage !== null;
  if (o.opens === null) {
    if (!breaking && (running(w, "stoker") === null || !boss || boss.own.phase < 2)) return;
    o.opens = secondStage !== null ? RUN.opens.falls : 0;
    if (secondStage !== null) {
      for (const id of ["coal left", "coal right", "coal air"]) w.off.add(id);
    } else {
      own(w, "walls crack", { x: 0, y: 1, z: hero.z }, 1.3);
    }
    return;
  }
  const { falls } = RUN.opens;
  const { first, every, warns, lasts, push } = RUN.gusts;
  const was = o.opens;
  o.opens += dt;
  if (passes(was, dt, falls) || (secondStage !== null && !w.off.has("coal air"))) {
    for (const id of ["coal left", "coal right", "coal air"]) w.off.add(id);
    own(w, "walls fall", { x: 0, y: 0, z: hero.z }, 1.6);
  }
  // Form 2 tender hazard: periodic roaring firebox vent surges scorching one of the three tender lanes.
  if (secondStage !== null && w.meet === null && w.won === null && secondStage > 5.5 && passes((secondStage - 5.5) % 10.5, dt, 0.05)) {
    const lane = chance(w) < 0.65 ? laneOf(hero.x) : Math.floor(chance(w) * 3);
    const zMid = (CARS.tender[0] + CARS.tender[1]) / 2;
    layZone(w, null, { x: LANES[lane]!.x, y: 0, z: zMid }, { kind: "engine-vent", warn: 1.35, lasts: 1.1, damage: 11, push: 4, hw: 1.25, hd: (CARS.tender[1] - CARS.tender[0]) / 2 - 0.6, tall: 2.0 });
    own(w, "engine vent", { x: LANES[lane]!.x, y: 1.2, z: CARS.tender[1] - 0.5 }, 1.3);
  }
  if (w.meet !== null) {
    o.gust = null;
    return;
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
