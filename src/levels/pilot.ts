import type { V3 } from "../arena/banisher";
import { placeOf, type Spell, SPELLS } from "../arena/cards";
import type { UpgradeId } from "../arena/upgrades";
import { type WeaponName, weaponStats } from "../arena/weapons";
import { FOES } from "./foes";
import { footing, outOf, poseOf } from "./ground";
import { barOf, isBetween, kindOf, tuneOf } from "./bars";
import { isAloft, weakOf } from "./hits";
import { advance, createWorld } from "./play";
import { clamp, dangerOf, DRAPED, flatGap, type Foe, headingTo, inZone, isClear, type Level, type Orders, pathAt, type Spot, STAND, STEP, turnTo, type World, type Zone } from "./world";

/** A machine that plays a level as a person might: it shows how long a level takes, and that it can be won. */

/** `aim` is how far it misses in radians, `quick` the seconds until it answers a danger, and `sure` how often it does. */
export interface Skill {
  aim: number;
  quick: number;
  sure: number;
  /** Seconds it looks around in when nothing presses it. */
  looks: number;
}
export const SKILLS = {
  new: { aim: 0.034, quick: 0.3, sure: 0.55, looks: 2.2 },
  fair: { aim: 0.022, quick: 0.22, sure: 0.78, looks: 1.2 },
  good: { aim: 0.012, quick: 0.16, sure: 0.93, looks: 0.4 },
} as const satisfies Record<string, Skill>;

/** Upgrades as five borders between parts may give them, for measuring what a boss is worth to whoever has them all. */
export const LOADOUTS = {
  bare: [],
  sharp: ["lamplighter", "telescope", "crescent", "sight", "angel"],
  bursts: ["toy", "nightlight", "mirror", "collapse", "stand"],
  mixed: ["telescope", "toy", "crescent", "blanket", "sight"],
} as const satisfies Record<string, readonly UpgradeId[]>;

/** Perception and exploit-testing modes for the automated pilot. */
export type PilotMode = "classic" | "fair-view" | "cover-camp";

/** What the pilot keeps in mind between two steps. */
export interface Pilot {
  /** Uses all six weapons and cards, each where it is good, instead of three and three. */
  arsenal: boolean;
  skill: Skill;
  mode: PilotMode;
  campTime: number;
  yaw: number;
  pitch: number;
  luck: number;
  err: [number, number];
  errT: number;
  wait: number;
  side: 1 | -1;
  turnSide: number;
  /** Dangers it has already decided about: by foe and attack, or by bolt. */
  judged: Map<string, boolean>;
  part: number;
  /** Where it last got on, and since when it has not; above 0, `back` are the seconds for which it walks back along the path. */
  got: { x: number; z: number; t: number };
  back: number;
}
export const createPilot = (w: World, skill: Skill = SKILLS.fair, seed = 7, arsenal = false, mode: PilotMode = "classic"): Pilot => ({
  arsenal, skill, mode, campTime: 0, yaw: w.hero.yaw, pitch: 0, luck: seed, err: [0, 0], errT: 0, wait: 0, side: 1, turnSide: 0, judged: new Map(), part: w.part, got: { x: w.hero.x, z: w.hero.z, t: w.time }, back: 0,
});
const roll = (p: Pilot): number => {
  p.luck = (p.luck * 1664525 + 1013904223) >>> 0;
  return p.luck / 4294967296;
};

/** A camera straight behind him, so that what he looks at lies on his shot. */
export function eyeOf(w: World, yaw: number, pitch: number): [number, number, number] {
  const { x, y, z } = w.hero;
  const flat = Math.cos(pitch) * 2.6;
  return [x - Math.sin(yaw) * flat, y + 1.65 + Math.sin(pitch) * 2.6, z - Math.cos(yaw) * flat];
}

const isGround = (w: World, x: number, z: number): boolean => {
  const under = footing(w, { x, y: w.hero.y, z }, 0.7);
  return under !== null && under.y > w.hero.y - 0.9;
};
const inDanger = (at: Spot, zones: readonly Zone[]): boolean => zones.some((zone) => (zone.damage > 0 || (zone.slows ?? 1) < 0.7) && inZone(zone, at, 0.5));

/** Finds a nearby low solid box wall with valid ground on the far side from `foe`. */
function coverSpot(w: World, foe: Foe): Spot | null {
  const { hero } = w;
  let best: { spot: Spot; score: number } | null = null;
  const toFoeX = foe.x - hero.x;
  const toFoeZ = foe.z - hero.z;
  for (const wall of w.walls) {
    if (wall.shape !== "box" || wall.see) continue;
    if (wall.id !== undefined && w.off.has(wall.id)) continue;
    const pose = poseOf(w, wall.mover);
    const center = wall.mover !== undefined ? outOf(pose, { x: wall.x, y: 0, z: wall.z }) : { x: wall.x, y: 0, z: wall.z };
    const high = (wall.mover !== undefined ? pose.y : 0) + wall.high;
    if (high - hero.y < 0.45 || high - hero.y > 1.8) continue;
    if (Math.hypot(center.x - hero.x, center.z - hero.z) > 10) continue;
    const dx = center.x - foe.x;
    const dz = center.z - foe.z;
    const len = Math.hypot(dx, dz) || 1;
    const [ux, uz] = [dx / len, dz / len];
    const turn = (wall.turn ?? 0) + (wall.mover !== undefined ? pose.turn : 0);
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const [lx, lz] = [ux * c - uz * s, ux * s + uz * c];
    const extent = Math.min(
      Math.abs(lx) > 1e-4 ? wall.hw / Math.abs(lx) : Infinity,
      Math.abs(lz) > 1e-4 ? wall.hd / Math.abs(lz) : Infinity,
    );
    const reach = (Number.isFinite(extent) ? extent : Math.max(wall.hw, wall.hd)) + 1.3;
    const spot: Spot = { x: center.x + ux * reach, y: hero.y, z: center.z + uz * reach };
    if (!isGround(w, spot.x, spot.z)) continue;
    const toWallX = center.x - hero.x;
    const toWallZ = center.z - hero.z;
    const between = toWallX * toFoeX + toWallZ * toFoeZ > 0 && Math.hypot(toWallX, toWallZ) < Math.hypot(toFoeX, toFoeZ);
    const score = Math.hypot(spot.x - hero.x, spot.z - hero.z) - (between ? 4 : 0);
    if (!best || score < best.score) best = { spot, score };
  }
  return best?.spot ?? null;
}

/** What it shoots at: the weak spot, and now and then, or while that is hidden, the nearest piece that can be broken off. */
function targetOf(w: World, foe: Foe): V3 {
  const list = kindOf(foe).boss ? (kindOf(foe).volumes?.(foe, w) ?? []) : [];
  const from: V3 = [w.hero.x, w.hero.y + 1.5, w.hero.z];
  const far = ({ x, y, z }: Spot): number => Math.hypot(x - from[0], y - from[1], z - from[2]);
  const pieces = list.filter((one) => one.piece !== undefined && isClear(w, from, [one.x, one.y, one.z])).sort((a, b) => far(a) - far(b));
  const piece = pieces[0];
  if (piece && (w.time % 12 < 6 || !list.some((one) => one.weak && one.piece === undefined))) return [piece.x, piece.y, piece.z];
  return weakOf(w, foe);
}

/** The weapon that somebody with all six would take now. */
function choice(w: World, foe: Foe, gap: number, crowd: number): WeaponName {
  const { boss, tune } = kindOf(foe);
  const pieces = boss ? (kindOf(foe).volumes?.(foe, w) ?? []).filter(({ piece }) => piece !== undefined).length : 0;
  if (gap > 14) return "telescope";
  if (pieces > 1) return gap < 9 ? "nightlight" : "toy";
  if (gap < 4.5) return "crescent";
  if (crowd > 2) return w.time % 16 < 8 ? "toy" : "mirror";
  if (boss) return w.time % 24 < 8 ? "mirror" : w.time % 24 < 16 ? "telescope" : "nightlight";
  return tune.health > 100 && gap > 8 ? "telescope" : "lamplighter";
}

/** What it would press now. */
export function steer(w: World, p: Pilot): Orders {
  const { hero, level } = w;
  const { skill } = p;
  if (w.pendingChoices && w.pendingChoices.length > 0) {
    return { ...STAND, yaw: p.yaw, pitch: p.pitch, eye: eyeOf(w, p.yaw, p.pitch), chooseUpgrade: w.pendingChoices[0] };
  }
  if (w.meet) return { ...STAND, yaw: (p.yaw = hero.yaw), eye: eyeOf(w, hero.yaw, 0) };
  if (w.part !== p.part) [p.part, p.wait] = [w.part, skill.looks * 1.5];
  p.wait = Math.max(0, p.wait - STEP);
  if ((p.errT -= STEP) <= 0) [p.err, p.errT] = [[(roll(p) - 0.5) * 2, (roll(p) - 0.5) * 2], 0.25 + roll(p) * 0.3];
  const breast: [number, number, number] = [hero.x, hero.y + 1.5, hero.z];
  const fairView = p.mode === "fair-view";
  const inView = (x: number, z: number): boolean => Math.abs(turnTo(p.yaw, Math.atan2(x - hero.x, z - hero.z))) < 1.15;
  const aimPoint = (foe: Foe): V3 =>
    fairView && Math.abs(turnTo(p.yaw, headingTo(hero, foe))) > 0.65
      ? [foe.x, foe.y + tuneOf(foe).tall * 0.55, foe.z]
      : targetOf(w, foe);
  const seen = w.foes
    .filter((foe) => !isAloft(foe) && foe.mood !== "held" && (!fairView || inView(foe.x, foe.z) || flatGap(foe, hero) < 3.2))
    .map((foe) => ({ foe, at: aimPoint(foe), gap: flatGap(foe, hero) }))
    .filter(({ at, gap }) => gap < 34 && isClear(w, breast, at))
    .sort((a, b) => a.gap + (kindOf(a.foe).boss ? 6 : 0) - b.gap - (kindOf(b.foe).boss ? 6 : 0));
  const shot = w.bolts.find((bolt) => bolt.health !== null && flatGap(bolt, hero) < 14);
  const first = seen[0];
  const orders: Orders = { ...STAND, yaw: p.yaw, pitch: p.pitch, eye: [0, 0, 0] };

  // Where to look.
  const on = pathAt(level, w.s + 3);
  let [yaw, pitch] = [headingTo(hero, on), 0.05];
  if (Math.hypot(on.x - hero.x, on.z - hero.z) < 0.4) yaw = on.heading;
  let [aimed, far] = [false, 0];
  const goal: V3 | null = shot && (!first || first.gap > 5) ? [shot.x, shot.y, shot.z] : first ? first.at : null;
  if (goal) {
    far = Math.hypot(goal[0] - hero.x, goal[2] - hero.z);
    const wrong = skill.aim * (1 + Math.min(1, far / 18));
    yaw = Math.atan2(goal[0] - hero.x, goal[2] - hero.z) + p.err[0] * wrong;
    pitch = Math.atan2(hero.y + 1.65 - goal[1], far) + p.err[1] * wrong;
    aimed = true;
  }
  const turned = turnTo(p.yaw, yaw);
  const fast = 5.5 * STEP * (hero.draped > 0 ? DRAPED : 1);
  p.yaw += clamp(turned, -fast, fast);
  p.pitch += clamp(pitch - p.pitch, -3.5 * STEP, 3.5 * STEP);
  [orders.yaw, orders.pitch, orders.eye] = [p.yaw, clamp(p.pitch, -1.2, 1.2), eyeOf(w, p.yaw, clamp(p.pitch, -1.2, 1.2))];

  // Where to go, as a heading over the ground; null to stand.
  let way: number | null = null;
  const boss = w.foes.find((foe) => kindOf(foe).boss);
  if (first && first.gap < 26) {
    const to = headingTo(hero, first.foe);
    const near = first.gap - tuneOf(first.foe).radius;
    if (roll(p) < 0.004) p.side = p.side === 1 ? -1 : 1;
    // To a boss it goes close now and then, as people do.
    const wish = boss && w.time % 15 > 10 ? 5 : kindOf(first.foe).tune.ranged || boss ? 9 : 5.5;
    way = near < wish - 1.5 ? to + Math.PI + p.side * 0.7 : near > wish + 5 ? to + p.side * 0.5 : to + (p.side * Math.PI) / 2;
    orders.aim = near > 7 && Math.abs(turned) < 0.2;
    p.got = { x: hero.x, z: hero.z, t: w.time };
  } else if (p.wait === 0) {
    // In a corner beside a door it goes back a little, as anybody would.
    if (Math.hypot(hero.x - p.got.x, hero.z - p.got.z) > 0.6) p.got = { x: hero.x, z: hero.z, t: w.time };
    else if (w.time - p.got.t > 4) [p.back, p.got] = [1.6, { x: hero.x, z: hero.z, t: w.time }];
    p.back = Math.max(0, p.back - STEP);
    way = headingTo(hero, p.back > 0 ? pathAt(level, Math.max(0, w.s - 7)) : on);
  }
  if (p.mode === "cover-camp") {
    const nearbyFoe = first && first.gap < 24
      ? first.foe
      : w.foes
          .filter((foe) => !isAloft(foe) && foe.mood !== "held" && flatGap(foe, hero) < 24)
          .sort((a, b) => flatGap(a, hero) - flatGap(b, hero))[0];
    const spot = nearbyFoe ? coverSpot(w, nearbyFoe) : null;
    if (nearbyFoe && spot) {
      const camping = p.campTime < 4.5;
      p.campTime = (p.campTime + STEP) % 6.5;
      p.got = { x: hero.x, z: hero.z, t: w.time };
      if (camping) {
        way = Math.hypot(spot.x - hero.x, spot.z - hero.z) > 0.45 ? headingTo(hero, spot) : null;
        orders.aim = false;
      } else if (!first) {
        way = headingTo(hero, nearbyFoe) + p.side * (Math.PI / 2);
      }
    } else {
      p.campTime = 0;
    }
  }
  // It walks out of whatever is about to hurt, the shorter way.
  if (inDanger(hero, w.zones)) {
    for (const far_ of [1.2, 2.4, 3.6, 5]) {
      const free = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (way ?? p.yaw) + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 4)).find((h) => {
        const at = { x: hero.x + Math.sin(h) * far_, y: hero.y, z: hero.z + Math.cos(h) * far_ };
        return isGround(w, at.x, at.z) && !inDanger(at, w.zones);
      });
      if (free === undefined) continue;
      way = free;
      orders.aim = false;
      break;
    }
  }
  if (way !== null) {
    // Never over an edge while it fights; along the way through the path knows best.
    const steps = (h: number): boolean => isGround(w, hero.x + Math.sin(h) * 0.9, hero.z + Math.cos(h) * 0.9);
    if (first && first.gap < 26 && !steps(way)) {
      const other = [0.6, -0.6, 1.2, -1.2, 1.9, -1.9, Math.PI].map((d) => way! + d).find(steps);
      way = other ?? null;
      if (roll(p) < 0.05) p.side = p.side === 1 ? -1 : 1;
    }
  }
  if (way !== null) {
    const d = way - p.yaw;
    [orders.ahead, orders.right] = [Math.cos(d), -Math.sin(d)];
  }

  // When to dodge.
  const answer = (key: string): boolean => {
    let yes = p.judged.get(key);
    if (yes === undefined) p.judged.set(key, (yes = roll(p) < skill.sure));
    return yes;
  };
  if (hero.dodging === null && hero.dodgeWait === 0 && hero.on) {
    let now = (hero.snared > 0.2 || hero.draped > 0.2 || hero.pinned !== null) && roll(p) < 0.08;
    for (const foe of w.foes) {
      const left = dangerOf(foe, kindOf(foe), hero);
      if (fairView && (!inView(foe.x, foe.z) || foe.t < skill.quick * 0.5)) continue;
      const limit = skill.quick * 0.6;
      if (left !== null && left < limit && left > -0.1 && flatGap(foe, hero) < kindOf(foe).tune.near + 2 && answer(`${foe.id} ${Math.round(w.time - foe.t)}`)) now = true;
    }
    for (const bolt of w.bolts) {
      if (fairView && !inView(bolt.x, bolt.z)) continue;
      const gap = Math.hypot(bolt.x - hero.x, bolt.y - hero.y - 1, bolt.z - hero.z);
      const speed = Math.hypot(bolt.vx, bolt.vy, bolt.vz) || 1;
      const closing = (bolt.vx * (hero.x - bolt.x) + bolt.vz * (hero.z - bolt.z)) / (gap || 1) / speed;
      const left = gap / speed;
      if (closing > 0.85 && left < 0.22 && answer(`b${bolt.id}`)) now = true;
    }
    for (const zone of w.zones) {
      if (fairView && !inView(zone.x, zone.z) && !inZone(zone, hero, 0)) continue;
      if (zone.damage > 0 && zone.hit === null && zone.warn - zone.t < 0.15 && zone.t < zone.warn + 0.05 && inZone(zone, hero, 0.2) && answer(`z${zone.id}`)) now = true;
    }
    if (now) {
      orders.dodge = true;
      // Sideways where there is ground across the dive distance, and explicitly back otherwise (neutral Space dives forward).
      const safeGround = (dx: number, dz: number): boolean =>
        isGround(w, hero.x + dx * 2, hero.z + dz * 2) && isGround(w, hero.x + dx * 3.8, hero.z + dz * 3.8);
      const sides = ([1, -1] as const).filter((side) => safeGround(-Math.cos(p.yaw) * side, Math.sin(p.yaw) * side));
      if (sides.length) {
        orders.ahead = 0;
        orders.right = sides.includes(Math.sign(orders.right) as 1) ? Math.sign(orders.right) : sides[0]!;
      } else if (safeGround(-Math.sin(p.yaw), -Math.cos(p.yaw))) {
        orders.ahead = -1;
        orders.right = 0;
      } else {
        orders.dodge = hero.snared > 0;
        orders.ahead = -1;
        orders.right = 0;
      }
    }
  }

  // Weapons, shots and cards.
  const gun = weaponStats(hero.weapon, w.upgrades.has(hero.weapon));
  if (!first && hero.shots < gun.shots) orders.reload = true;
  if (aimed) {
    const off = Math.hypot(turnTo(p.yaw, yaw), p.pitch - pitch);
    if (off < 0.03 && far < 32) orders.fire = true;
    const wants = p.arsenal && first ? choice(w, first.foe, first.gap, seen.length) : first && (first.gap > 13 || (boss && first.foe === boss)) && skill.sure > 0.7 ? "telescope" : first && first.gap < 4.5 && skill.sure > 0.7 ? "crescent" : "lamplighter";
    if (wants !== hero.weapon && hero.cool === 0 && hero.reloading === 0 && hero.drawing === 0 && roll(p) < 0.02) orders.weapon = wants;
  }
  if (first && !hero.casting && roll(p) < 0.03 * skill.sure) {
    const stars = hero.lucidity;
    if (hero.health < 55 && stars >= SPELLS.embrace.cost && !boss) orders.cast = "embrace";
    else if (p.arsenal && hero.health < 60 && stars >= SPELLS.blanket.cost && !w.blanket) orders.cast = "blanket";
    else if (p.arsenal && stars >= SPELLS.collapse.cost && (seen.length > 2 || boss) && w.time % 30 < 15) orders.cast = "collapse";
    else if (stars >= SPELLS.angel.cost && (seen.length > 2 || boss)) orders.cast = "angel";
    else if (p.arsenal && stars >= SPELLS.stand.cost && stars < 2 && seen.filter(({ gap }) => gap < 5).length > 1) orders.cast = "stand";
    else if (hero.health < 40 && stars >= SPELLS.sight.cost && stars < 3) orders.cast = "sight";
  }
  // The machine plays whatever is on the key where it would have played the first card.
  if (orders.cast && !w.hand.includes(orders.cast)) {
    const held = w.hand[placeOf(orders.cast)]!;
    orders.cast = held === "thread" && seen.length < 2 ? null : held;
  }
  return level.pilot ? level.pilot(w, orders) : orders;
}

export interface Report {
  level: string;
  /** Whether it came to the end; seconds of play, without those lost to a fall that began a part anew. */
  won: boolean;
  seconds: number;
  falls: number;
  /** How often a part had to be begun anew. */
  retries: number;
  /** The same for each part. */
  triesByPart: number[];
  lostHealth: number;
  felled: number;
  hits: number;
  /** What it shot with and which cards it played, and how often. */
  used: Record<string, number>;
  /** Seconds in which each mark of the boss, its fall being the last, was reached after it had risen; what broke off it; and when a bar was empty and its next form there. */
  boss: { marks: number[]; pieces: string[]; health: number; bars: number[] } | null;
  /** Seconds spent in each part, and the beats with their seconds. */
  parts: number[];
  beats: { id: string; begun: number; lasts: number }[];
  /** Where it stood when it gave up. */
  stuck: { s: number; part: number; x: number; y: number; z: number; foes: string[]; open: string[] } | null;
  /** Aggregated AI coordinator, perception, and pacing director telemetry across turns. */
  ai: { teleports: number; oscillations: number; deflections: number; barks: number; directorPeaks: number };
}

/** Plays a whole level, from any part. Whoever falls begins the part again, as in the game. */
export function playThrough(level: Level, { skill = SKILLS.fair, seed = 1, part = 0, patience = 90, most = 900, watch, upgrades = false, loadout, arsenal = false, mode = "classic", hand }: { skill?: Skill; seed?: number; part?: number; patience?: number; most?: number; watch?: (w: World) => void; upgrades?: boolean; loadout?: readonly UpgradeId[]; arsenal?: boolean; mode?: PilotMode; hand?: readonly Spell[] } = {}): Report {
  const report: Report = {
    level: level.name, won: false, seconds: 0, falls: 0, retries: 0, triesByPart: level.parts.map(() => 0), lostHealth: 0, felled: 0, hits: 0, used: {}, boss: null, parts: level.parts.map(() => 0), beats: [], stuck: null,
    ai: { teleports: 0, oscillations: 0, deflections: 0, barks: 0, directorPeaks: 0 },
  };
  let from = part;
  let [clean, all] = [0, 0];
  let partUpgrades: UpgradeId[] = [...(loadout ?? [])];
  for (let turn = 0; turn < 30; turn++) {
    const w = createWorld(level, { seed: seed * 31 + turn, part: from, upgrades: partUpgrades, skipUpgradeOffer: !upgrades, hand });
    const pilot = createPilot(w, skill, seed * 977 + turn, arsenal, mode);
    let risen: number | null = null;
    let reached = 0;
    let [best, since, since0] = [w.s, 0, clean];
    const marks: number[] = [];
    const savedByPart: UpgradeId[][] = [];
    savedByPart[from] = [...partUpgrades];
    while (!w.over) {
      advance(w, steer(w, pilot));
      watch?.(w);
      const big = w.foes.find((foe) => kindOf(foe).boss && foe.mood !== "rise");
      if (big && risen === null) [risen, report.boss] = [w.time, { marks: [], pieces: [], health: big.health, bars: [] }];
      if (!big) reached = 0;
      if (big && report.boss) {
        const { marks: at, health } = barOf(big);
        for (; !isBetween(big) && reached < at.length && big.health <= at[reached]! * health; reached++) report.boss.marks.push(w.time - risen!);
      }
      for (const event of w.events) {
        if (event.kind === "shot" || event.kind === "cast") {
          const what = event.kind === "shot" ? event.weapon : event.spell;
          report.used[what] = (report.used[what] ?? 0) + 1;
        }
        if (event.kind === "piece") report.boss?.pieces.push(`${event.piece} ${(w.time - (risen ?? w.time)).toFixed(0)}`);
        if (event.kind === "bar") {
          report.boss?.bars.push(w.time - (risen ?? w.time));
          reached = 0;
        }
        if (event.kind === "fall" && FOES[event.who].boss && risen !== null) report.boss?.marks.push(w.time - risen);
        if (event.kind === "fell") report.falls++;
        if (event.kind === "part") {
          marks[event.part] = w.time;
          savedByPart[event.part] = [...w.upgrades];
        }
        if (event.kind === "upgrade-chosen") savedByPart[w.part] = [...w.upgrades];
        if (event.kind === "done") {
          const { begun } = w.beats[event.beat]!;
          if (!report.beats.some(({ id }) => id === event.beat)) report.beats.push({ id: event.beat, begun: since0 + begun!, lasts: w.time - begun! });
        }
      }
      const done = Object.values(w.beats).filter((beat) => beat.done !== null).length;
      const mark = w.s + done * 5 + w.felled * 5 + w.landed;
      if (mark > best + 0.5) [best, since] = [mark, w.time];
      w.events.length = 0;
      all += STEP;
      if (w.time - since > patience || all > most) {
        report.stuck = {
          s: w.s, part: w.part, x: w.hero.x, y: w.hero.y, z: w.hero.z, foes: w.foes.map((foe) => `${foe.who} ${foe.mood} ${foe.x.toFixed(1)} ${foe.y.toFixed(1)} ${foe.z.toFixed(1)} hp ${foe.health.toFixed(0)}`),
          open: level.beats.filter(({ id }) => w.beats[id]!.begun !== null && w.beats[id]!.done === null).map(({ id }) => id),
        };
        break;
      }
    }
    const until = w.won !== null ? w.time : (marks[w.part] ?? 0);
    level.parts.forEach((_, i) => {
      if (marks[i] === undefined || (i === w.part && w.won === null)) return;
      report.parts[i]! += (marks[i + 1] ?? w.time) - marks[i]!;
    });
    clean += until;
    since0 = clean;
    report.lostHealth += w.lostHealth;
    report.felled += w.felled;
    report.hits += w.fired ? w.landed : 0;
    if (w.ai) {
      report.ai.teleports += w.ai.teleports;
      report.ai.oscillations += w.ai.oscillations;
      report.ai.deflections += w.ai.deflections;
      report.ai.barks += w.ai.barks;
    }
    report.ai.directorPeaks += w.director?.peakCount ?? 0;
    if (w.won !== null) report.won = true;
    if (w.won !== null || report.stuck) break;
    report.retries++;
    report.triesByPart[w.part]!++;
    from = w.part;
    partUpgrades = savedByPart[from] ?? partUpgrades;
  }
  report.seconds = clean;
  return report;
}
