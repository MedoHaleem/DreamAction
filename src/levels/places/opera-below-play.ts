import { kindOf } from "../bars";
import { deal } from "../blows";
import { LUSTRE, type LustreOwn } from "../foes/lustre";
import { footing } from "../ground";
import { clamp, FETCHES, flatGap, hurt, isLeftBy, layZone, moodOf, pathAt, passes, sees, smooth, type Spot, tell, turnTo } from "../world";
import { BARGES, BOLTS, CLAPS, HALL, LEAP, LOCK, LOCKS, PIVOTS, QUARTERS, RISE, STALLS, SWEEP, SWEEPS } from "./opera-below";
import { S } from "./opera-plan";
import { isDone, isLit, isOn, isShot, type Knot, type Opera, say, tie, watch } from "./opera-tools";

/** What the first detour does: mirrors that turn on every third tick, two barges, locks, an audience that claps, and the wreck that rises. */
export interface Below {
  /** Seconds since the mirrors last began to turn, and how many quarters they have turned. */
  ticks: number;
  quarters: number;
  /** Seconds for which the glass has kept the Lustre from him. */
  hidden: number;
  /** Seconds for which he has been up in the pit or the stalls, with somebody left on the landing below. */
  above: number;
  /** Seconds for which each barge has been on its way; null while it lies still. */
  barge: number | null;
  ferry: number | null;
  /** Which candelabra have swept. */
  swept: number;
  /** The chain of the ferry, the locks, and the bolts of the wreck. */
  winch: Knot[];
  locks: Knot[];
  bolts: Knot[];
  /** Seconds until the next wave of hands, and for which the wreck has been rising. */
  claps: number;
  rises: number | null;
}
export const WINCH: Spot = { x: -6.7, y: -7.6, z: 255.4 };

export function openBelow(w: Opera): Below {
  const up = isDone(w, "crown");
  const over = (barge: keyof typeof BARGES, beat: string): number | null => (isDone(w, beat) ? BARGES[barge].seconds : null);
  const own: Below = {
    ticks: 0, quarters: 0, hidden: 0, above: 0, barge: over("barge", "candelabra"), ferry: over("ferry", "locks"), swept: 0,
    winch: [isDone(w, "locks") ? { fell: 99 } : null], locks: LOCKS.map(() => (isDone(w, "locks") ? { fell: 99 } : null)), bolts: BOLTS.map(() => (up ? { fell: 99 } : null)), claps: 3, rises: up ? RISE.seconds : null,
  };
  if (up) {
    w.movers.crown!.now.y = RISE.high;
    w.off.delete(LEAP.id);
  }
  for (const name of ["barge", "ferry"] as const) if (own[name] !== null) Object.assign(w.movers[name]!.now, BARGES[name].to);
  return own;
}

/** Half the width of the middle aisle; how far the Lustre goes in it, how high it climbs over the glass, and after how many seconds out of his sight. */
const AISLES = { half: 5, r: 2.2, over: 4.2, after: 1.2 } as const;
/** When the players are gone the mirrors turn on until the next row on his way out stands open. */
export function glassTurns(w: Opera): boolean {
  const { quarters, ticks } = w.own.below;
  return isOn(w, "quarter-turns") || isOn(w, "on-three") || (isDone(w, "on-three") && (quarters % 2 === (w.hero.z > HALL.z + AISLES.half ? 1 : 0) || ticks < QUARTERS.takes));
}
/** On every third tick all mirrors turn by a quarter, and sweep whoever leans on them. */
function turnGlass(w: Opera, dt: number): void {
  const own = w.own.below;
  const { every, takes, ticks, damage, points, push } = QUARTERS;
  if (!glassTurns(w)) return;
  for (const left of ticks) if (passes(own.ticks, dt, every - left)) say(w, "tick", { x: -56, y: 5, z: 270 });
  own.ticks += dt;
  if (own.ticks >= every) {
    own.ticks -= every;
    own.quarters++;
    say(w, "quarter", { x: -56, y: 5, z: 270 });
  }
  const turns = own.quarters > 0 && own.ticks < takes;
  const { hero } = w;
  for (const { id, x, z, hw, open } of PIVOTS) {
    const { now } = w.movers[id]!;
    now.turn = (own.quarters - 1 + (own.quarters ? smooth(0, takes, own.ticks) : 1) + (open ? 1 : 0)) * (Math.PI / 2);
    if (!turns) continue;
    const at = { x, z };
    // The half of the glass that comes at somebody takes him along, away from the pivot.
    const swept = (one: Spot, r: number): { x: number; z: number } | null => {
      const gap = flatGap(one, at);
      if (gap > hw + r || gap < 0.25 || Math.abs(one.y - 3) > 1.5) return null;
      const round = Math.atan2(one.x - x, one.z - z);
      const off = Math.min(...[0, Math.PI].map((half) => Math.abs(turnTo(round, now.turn + Math.PI / 2 + half))));
      return Math.sin(off) * gap < r + 0.3 ? { x: Math.sin(round) * push, z: Math.cos(round) * push } : null;
    };
    const his = swept(hero, 0.32);
    if (his && hurt(w, damage, { x, y: 4, z })) {
      [hero.kx, hero.kz] = [his.x, his.z];
      say(w, "mass-hit", hero);
    }
    for (const foe of [...w.foes]) {
      const its = foe.mood === "rise" || w.dream - (w.own.struck.get(foe.id) ?? -9) < 1 ? null : swept(foe, kindOf(foe).tune.radius);
      if (!its) continue;
      w.own.struck.set(foe.id, w.dream);
      say(w, "mass-hit", foe);
      deal(w, foe, "mass", { points, way: [its.x, 0, its.z], push });
    }
  }
}

/** The Lustre of the hall never stays behind the glass: it climbs over the rows, into the aisle in which he stands. */
function follow(w: Opera, dt: number): void {
  const own = w.own.below;
  if (!isOn(w, "on-three")) return void (own.hidden = 0);
  const foe = w.foes.find(({ who }) => who === "lustre");
  if (!foe) return;
  const its = foe.own as unknown as LustreOwn;
  const aisle = ({ z }: { z: number }): number => (Math.abs(z - HALL.z) < AISLES.half ? 0 : Math.sign(z - HALL.z));
  const { hero } = w;
  const shut = its.down === null && !sees(w, foe, hero);
  own.hidden = shut ? own.hidden + dt : 0;
  if (own.hidden > AISLES.after) its.stays = { x: clamp(hero.x, HALL.x - 6, HALL.x + 6), z: HALL.z + aisle(hero) * 7.5, r: aisle(hero) ? 1 : AISLES.r };
  // High enough to clear the glass until it hangs in the aisle that it is after.
  if (its.stays) its.high = Math.abs(foe.z - its.stays.z) > its.stays.r + 0.4 ? AISLES.over : LUSTRE.high;
}

/** A barge leaves as soon as he stands on it and nothing holds it any more. The answer says when it lands. */
function sail(w: Opera, name: keyof typeof BARGES, free: boolean, dt: number): boolean {
  const own = w.own.below;
  const { from, to, seconds, hw, hd } = BARGES[name];
  const { hero } = w;
  if (own[name] === null) {
    if (!free || hero.on?.mover !== name || Math.max(Math.abs(hero.x - from.x) / hw, Math.abs(hero.z - from.z) / hd) > 0.86) return false;
    own[name] = 0;
    say(w, "casts-off", from);
  }
  const before = own[name]!;
  if (before >= seconds) return false;
  // Whoever has leapt off again as it cast off is fetched.
  const left = isLeftBy(w, [name], from, to);
  own[name] = left ? Math.max(0, before - dt * FETCHES) : before + dt;
  const k = clamp(own[name]! / seconds, 0, 1);
  const way = k * 0.75 + smooth(0, 1, k) * 0.25;
  Object.assign(w.movers[name]!.now, { x: from.x + (to.x - from.x) * way, z: from.z + (to.z - from.z) * way });
  if (left && k === 0) own[name] = null;
  if (left || k < 1) return false;
  say(w, "lands", to);
  return true;
}
function playCanal(w: Opera, dt: number): void {
  const own = w.own.below;
  const { hero } = w;
  if (sail(w, "barge", isOn(w, "candelabra"), dt)) w.flags.add("candelabra");
  // Red candelabra bow over one half of the deck, and the deck takes their warning along.
  const { x, z } = w.movers.barge!.now;
  const next = SWEEPS[own.swept];
  if (own.barge !== null && next && x > next.x - 1.4) {
    own.swept++;
    layZone(w, null, { x, y: -9, z: z + next.side * 1.28 }, { kind: "sweep", hw: 3.1, hd: 1.2, tall: 2.2, ...SWEEP, push: 4 });
    say(w, "sweep-warn", { x: next.x, y: -8, z: z + next.side * 3.4 });
  }
  for (const zone of w.zones) if (zone.kind === "sweep") zone.x = x;

  // The ferry hangs on a chain until the island is quiet.
  if (own.winch[0] === null && isDone(w, "props")) {
    own.winch[0] = { bolt: tie(w, WINCH) };
    say(w, "knot-lit", WINCH);
  }
  watch(w, own.winch, 0, WINCH, dt);
  if (sail(w, "ferry", isShot(own.winch[0]) && isOn(w, "locks"), dt)) w.flags.add("locks");
  if (own.ferry === null || isDone(w, "locks")) return;
  const front = w.movers.ferry!.now.z + BARGES.ferry.hd;
  LOCKS.forEach((lock, i) => {
    watch(w, own.locks, i, lock, dt);
    if (own.locks[i] === null && lock.z - front < LOCK.sees) own.locks[i] = { bolt: tie(w, lock) };
    if (!isLit(own.locks[i]) || front < lock.z - 0.4) return;
    // Shot too late: it scrapes over the deck, low enough to dive below.
    w.bolts = w.bolts.filter(({ id }) => id !== (own.locks[i] as { bolt: number }).bolt);
    own.locks[i] = { fell: 0 };
    say(w, "lock-hits", { x: -4, y: -8, z: lock.z });
    if (hero.on?.mover === "ferry") hurt(w, LOCK.damage, { x: -4, y: -8, z: lock.z }, 6);
  });
}

/** Row after row lifts its hands, from the pit to the back: the wave strikes him and the players alike. */
function clap(w: Opera, dt: number): void {
  const own = w.own.below;
  const { every, warn, from, to, speed, hd, x, hw, damage, points } = CLAPS;
  for (const zone of w.zones) {
    if (zone.kind !== "claps" || zone.t < zone.warn) continue;
    for (const foe of [...w.foes]) if (foe.mood !== "rise" && passes(from - foe.z, speed * dt, from - zone.z)) deal(w, foe, "scald", { points });
  }
  if (!isOn(w, "applause") || !w.foes.length) return void (own.claps = 3.5);
  if ((own.claps -= dt) > 0) return;
  own.claps = every;
  layZone(w, null, { x, y: STALLS, z: from }, { kind: "claps", hw, hd, tall: 1.5, vz: -speed, warn, lasts: (from - to) / speed, damage, push: 3 });
  say(w, "claps-warn", { x, y: STALLS, z: from });
}

/** Four bolts hold the wreck down. Once they are shot it rises with whoever stands on it. */
function raise(w: Opera, dt: number): void {
  const own = w.own.below;
  if (own.rises === null) {
    if (!isOn(w, "crown")) return;
    BOLTS.forEach((at, i) => {
      own.bolts[i] ??= { bolt: tie(w, at) };
      watch(w, own.bolts, i, at, dt);
    });
    if (!own.bolts.every(isShot) || w.hero.on?.mover !== "crown") return;
    own.rises = 0;
    say(w, "crown-rises", RISE as unknown as Spot);
  }
  const { x, z } = RISE;
  const left = isLeftBy(w, ["crown"], { x, y: RISE.low, z }, { x, y: RISE.high, z });
  if (own.rises >= RISE.seconds && !(left && isOn(w, "crown"))) return;
  if (left) w.off.add(LEAP.id);
  // Whoever has stepped off again as it set off is fetched.
  own.rises = left ? Math.max(0, Math.min(own.rises, RISE.seconds) - dt * FETCHES) : own.rises + dt;
  const k = clamp(own.rises / RISE.seconds, 0, 1);
  w.movers.crown!.now.y = RISE.low + (RISE.high - RISE.low) * (k * 0.4 + smooth(0, 1, k) * 0.6);
  if (left && k === 0) own.rises = null;
  if (left || k < 1) return;
  w.off.delete(LEAP.id);
  say(w, "crown-up", { x: RISE.x, y: RISE.high, z: RISE.z });
}

/** Whoever has climbed out of the canal behind him comes on up the stair after him, or he would wait in the stalls for nobody. */
function climbs(w: Opera, dt: number): void {
  const own = w.own.below;
  const left = isOn(w, "undertow") && w.hero.y > -5 ? w.foes.filter((foe) => foe.beat === "undertow" && foe.y < -6) : [];
  own.above = left.length ? own.above + dt : 0;
  if (own.above < 4) return;
  own.above = 0;
  left.forEach((foe, i) => {
    const { heading: _, ...on } = pathAt(w.level, w.s - 5 - i * 2);
    Object.assign(foe, { ...on, was: { ...on }, home: { ...on }, vy: 0, lost: 0 });
    foe.on = footing(w, foe, 1)?.floor ?? null;
    moodOf(foe, "rise");
    tell(w, "rise", foe);
  });
}

export function playBelow(w: Opera, dt: number): void {
  if (w.s < S.salon || w.s > S.caught + 20) return;
  turnGlass(w, dt);
  follow(w, dt);
  climbs(w, dt);
  playCanal(w, dt);
  clap(w, dt);
  raise(w, dt);
}
