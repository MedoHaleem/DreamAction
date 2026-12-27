import type { Doing } from "../../arena/shape";
import { type Attack, bossDanger, bossDoing, bossMind, type BossOwn, bossOwn, type BossPlan, bossTakes, hasPiece, type Piece } from "../boss";
import { barOf, isBetween, tuneOf } from "../bars";
import { footing } from "../ground";
import { face, gapTo } from "../minds";
import {
  ahead, type Bar, blow, chance, clamp, type Foe, type FoeKind, headingTo, hurt, isClear, layZone, leadOn, lob, moodOf, passes, PLAIN, roomTo, smooth, type Spot, strikeUp, throwBolt, type Volume, type World,
} from "../world";
import { beached, crawl, crawlDanger, crawlDoing, crawlers, crawlTakes, crawlVolumes, turned as beaches, vault, VAULT } from "./leviathan-beached";
import type { Basin } from "./leviathan-crawl";
import { ACTS, aimOf, BARE, byHead, HEAD, type Knots, plus, REACH, sagOf, spineOf, spineThrough, type Stance, stanceAt, type Vec, wayOf, WHEN } from "./leviathan-curve";
import { shapes } from "./leviathan-shapes";

export * from "./leviathan-curve";

/**
 * The Leviathan: a river serpent with two bars of health, and a posture for each.
 *
 * On the first it stands in the water beside the deck, rooted at one of a few places, and holds on to the deck with two coils of
 * its own body. While its head is below or drawn up, those lie there to be shot. As the bar is empty it lets go and is under
 * water; where it comes again, `Beat.turns` says, and how it gets there the level (`pour`). On the second it is on dry ground:
 * see `leviathan-beached.ts`.
 *
 * What a level may tell it with `own` of its arrival:
 * - `spots: { x, y, z }[]`: the places where it can rise, the first one being where it arrives. Best 1.5 to 3 m beyond the
 *   edge of the deck. `y` is the height of the DECK there, not of the water: its body goes on for metres below that.
 *   Without them it takes its place of arrival and one to each side of it.
 * - `grips: { x, y, z, turn }[]`: two places on the edge of the deck where its coils take hold; `turn` looks from the edge
 *   onto the deck.
 * - `water`: metres from the deck down to the water, for foam and splashes; 0 when left out.
 * - `basin`: the ground of its second form, see there.
 * - `only`: one attack, for trials. With one of its second form it begins in that.
 *
 * Its whole body follows from one curve, worked out in `leviathan-curve.ts` and drawn from the same numbers by
 * `scripts/levels/creatures/leviathan.ts`: seven knots from below the water to the joint of its head. The body slides
 * along that curve, so what it stretches comes up out of the water and goes back there.
 */

// ---------- Its rules ----------

export interface Own extends BossOwn {
  spots: Spot[];
  /** Which of them it stands at, and for how many attacks. */
  spot: number;
  stays: number;
  /** How often it has used each attack. */
  had: Record<string, number>;
  water: number;
  /** Where he stood in the last steps, the latest first. */
  trail: Spot[];
  /** The coil that lies across the deck, for as long as it is seen; `t` is the second of the attack. */
  coil: (Spot & { turn: number; t: number }) | null;
  /** Where the wave has its gap, from its middle to its left. */
  gap: number;
  /** Whether he has seen it yet. */
  shown: boolean;
  /** From 0 to 2: goes after `phase` while it rages. */
  worn: number;
  /** Where its coils hold on to the deck, how far each has come up, 0 to 1, and seconds since it was torn off. */
  grips: Grip[];

  // Its second form, on the ground. The way its chest has come, the latest place first, and how many metres in all.
  way: Spot[];
  come: number;
  at: Spot | null;
  basin: Basin | null;
  /** While it pours in over the sill, between its forms. */
  pours: { route: readonly Spot[]; t: number } | null;
  /** Radians by which it turns its neck to him; how far it snaps, or below 0 the other way round. */
  look: number;
  aim: number;
  /** Metres of its rush, and the bollard in its way. */
  rush: number;
  hook: Spot | null;
  /** How far its hind part has swung round, and seconds since its last flood. */
  swing: number;
  calm: number;
}
export interface Grip extends Spot {
  turn: number;
  up: number;
  gone: number;
}
export type Leviathan = Foe<Own>;

const stanceOf = (foe: Leviathan): Stance => {
  const { act, t } = doing(foe);
  return stanceAt(act, t ?? 0, foe.way);
};
/** Tells its picture which way an act goes. */
const aims = (foe: Leviathan, aim: number): void => void (foe.way = wayOf(aim, foe.own.worn));
/** Which side an act goes to: 1 as it is written, -1 the other way round. */
export const sideOf = ({ way }: Pick<Foe, "way">): 1 | -1 => (aimOf(way) < 0 ? -1 : 1);
const outside = (foe: Leviathan, [x, y, z]: Vec): Spot => ahead(foe, z, x, y);
/** Where a place of its head is in the world, and which way its nose points. */
export function headOf(foe: Leviathan, place: Vec): Spot & { way: Vec } {
  const { knots, head } = stanceOf(foe);
  const [x, y, z] = byHead(head, [0, 0, 1]);
  const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
  return { ...outside(foe, plus(knots[6], byHead(head, place))), way: [x * cos + z * sin, y, z * cos - x * sin] };
}

/** How the stream of its breath runs now: from its mouth to where it ends. It takes its time to the far end. Null while there is none. */
export function streamOf(w: World, foe: Leviathan): { from: Spot; to: Spot; way: number; whole: number } | null {
  const run = foe.at - WHEN.breath.from;
  if (foe.attack !== "breath" || run < 0 || foe.at > WHEN.breath.to) return null;
  const { way: [dx, , dz], ...from } = headOf(foe, HEAD.mouth);
  const way = Math.atan2(dx, dz);
  const drop = (foe.y + 0.35 - from.y) / STREAM.far;
  const flat = 1 / Math.hypot(1, drop);
  const free = roomTo(w, from, [Math.sin(way) * flat, drop * flat, Math.cos(way) * flat], STREAM.far) * flat;
  const far = Math.min(free, Math.max(0.05, run * STREAM.fast));
  return { from, to: { x: from.x + Math.sin(way) * far, y: from.y + drop * far, z: from.z + Math.cos(way) * far }, way, whole: free };
}
export const STREAM = { far: 13, wide: 0.55, fast: 25.6 } as const;

/** Whether a part of its neck or head has come down on him. */
const meetsHim = ({ hero }: World, foe: Leviathan): boolean => volumes(foe).some(({ x, y, z, r }) => y - r < hero.y + 1.6 && Math.hypot(x - hero.x, z - hero.z) < r + 0.35);
const holds = (w: World, x: number, z: number, y: number): boolean => footing(w, { x, y, z }, 0.7) !== null;
/** Nothing that it only began goes on without it. */
const breaksOff = (w: World, foe: Leviathan): void => {
  w.zones = w.zones.filter((zone) => zone.by !== foe.id || zone.kind === "leviathan-oil" || (zone.kind === "leviathan-wave" && zone.t >= zone.warn));
  if (foe.own.coil) foe.own.coil.t = Math.max(foe.own.coil.t, WHEN.coil.sinks);
};
/** Comes up again somewhere else. Not by rising like a newcomer: its coils stay within reach meanwhile. */
function comesUp(w: World, foe: Leviathan): void {
  const { own } = foe;
  const others = own.spots.map((_, i) => i).filter((i) => i !== own.spot);
  own.spot = others.length ? others[Math.floor(chance(w) * others.length)]! : own.spot;
  own.stays = 0;
  Object.assign(foe, own.spots[own.spot]!);
  foe.was = { x: foe.x, y: foe.y, z: foe.z };
  foe.heading = headingTo(foe, w.hero);
  strikeUp(w, foe, "surface");
  moodOf(foe, "chase");
}
const aside = (w: World): 1 | -1 => (chance(w) < 0.5 ? 1 : -1);

/** How near he may be for an attack to make sense. */
const NEAR: Readonly<Record<string, number>> = { breath: 3.5, wave: 0, spit: 4, coil: 5 };
/** It shows all it can do: each attack waits until those that it could use as well have had their turn. */
const isDue = (name: string) => (w: World, foe: Leviathan): boolean => {
  const { had, last } = foe.own;
  const gap = gapTo(w, foe);
  return (had[name] ?? 0) <= Math.min(...Object.keys(NEAR).filter((other) => other !== last && gap >= NEAR[other]!).map((other) => had[other] ?? 0));
};

const bite: Attack<Own> = {
  seconds: ACTS.bite.seconds, warn: WHEN.bite.hits, far: 10.5, weight: 1.6, may: isDue("bite"),
  step(w, foe, at, dt) {
    const { locks, hits } = WHEN.bite;
    if (at < locks) face(foe, headingTo(foe, w.hero), dt, 0.14);
    if (passes(at - dt, dt, locks)) {
      const reach = clamp(gapTo(w, foe) + 0.25, 4, REACH);
      aims(foe, reach);
      const [from, to] = [1.4, reach + 0.45];
      layZone(w, foe, ahead(foe, (from + to) / 2), { kind: "leviathan-bite", hw: 0.85, hd: (to - from) / 2, turn: foe.heading, warn: hits - locks, lasts: 0.1, damage: 20, push: 8 });
    }
    if (passes(at - dt, dt, hits)) blow(w, foe, ahead(foe, aimOf(foe.way) - 0.4));
  },
};
const breath: Attack<Own> = {
  seconds: ACTS.breath.seconds, warn: WHEN.breath.from, may: isDue("breath"), near: NEAR.breath!, far: 17,
  step(w, foe, at, dt) {
    if (at <= dt) aims(foe, aside(w));
    if (at < 0.6) face(foe, headingTo(foe, w.hero), dt, 0.08);
    if (passes(at - dt, dt, WHEN.breath.from)) blow(w, foe, headOf(foe, HEAD.mouth));
    const stream = streamOf(w, foe);
    if (!stream || foe.struck) return;
    const { hero } = w;
    const { from, to } = stream;
    const [dx, dz, hx, hz] = [to.x - from.x, to.z - from.z, hero.x - from.x, hero.z - from.z];
    const k = (hx * dx + hz * dz) / (dx * dx + dz * dz || 1);
    if (k < 0 || Math.hypot(hx - dx * k, hz - dz * k) > STREAM.wide + 0.3 || from.y + (to.y - from.y) * k > hero.y + 2) return;
    // Low behind something it finds nobody.
    if (!isClear(w, [from.x, from.y, from.z], [hero.x, hero.y + 0.7, hero.z])) return;
    if (hurt(w, 24, from, 6)) foe.struck = true;
  },
};
const WAVE_WIDE = 11;
const wave: Attack<Own> = {
  seconds: ACTS.wave.seconds, warn: WHEN.wave.hits, may: isDue("wave"),
  step(w, foe, at, dt) {
    const { locks, hits } = WHEN.wave;
    if (at <= dt) aims(foe, aside(w));
    if (at < locks) face(foe, headingTo(foe, w.hero), dt, 0.14);
    if (passes(at - dt, dt, locks)) {
      // The gap is where he can get to, on ground.
      const gap = gapTo(w, foe);
      const free = [foe.side, -foe.side].map((side) => side * (2.1 + chance(w) * 1.5)).find((left) => {
        const there = ahead(foe, gap, left);
        return holds(w, there.x, there.z, w.hero.y);
      }) ?? 0;
      foe.side = foe.side === 1 ? -1 : 1;
      foe.own.gap = free;
      const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
      for (const [from, to] of [[-WAVE_WIDE, free - 1.4], [free + 1.4, WAVE_WIDE]] as const) {
        layZone(w, foe, ahead(foe, 1.7, (from + to) / 2), { kind: "leviathan-wave", hw: (to - from) / 2, hd: 0.5, turn: foe.heading, warn: hits - locks, lasts: 3.1, damage: 20, push: 7, vx: sin * WAVE_FAST, vz: cos * WAVE_FAST });
      }
    }
    if (!passes(at - dt, dt, hits)) return;
    blow(w, foe, outside(foe, [3.4 * sideOf(foe), 0, 1.2]));
    if (meetsHim(w, foe)) hurt(w, 20, foe, 7);
  },
};
export const WAVE_FAST = 7;
const spit: Attack<Own> = {
  seconds: ACTS.spit.seconds, warn: WHEN.spit[0], may: isDue("spit"), near: NEAR.spit!,
  step(w, foe, at, dt) {
    if (at <= dt) aims(foe, aside(w));
    if (at < 1) face(foe, headingTo(foe, w.hero), dt, 0.06);
    WHEN.spit.forEach((when, i) => {
      if (!passes(at - dt, dt, when)) return;
      if (i === 0) blow(w, foe, headOf(foe, HEAD.mouth));
      const from = headOf(foe, HEAD.mouth);
      const lasts = 1.15;
      // As the head goes from side to side, so do they, now short of him and now beyond; the middle one goes where he is going.
      const to = leadOn(w, lasts, i === 2 ? 0.7 : 0.2);
      if (i !== 2) for (const share of [1, 0.6]) {
        const [left, front] = [(2 - i) * sideOf(foe) * (1.8 + chance(w) * 0.4) * share, (i % 2 ? 1.9 : -1.3) * share];
        const there = ahead({ ...to, heading: foe.heading }, front, left);
        if (!holds(w, there.x, there.z, to.y)) continue;
        [to.x, to.z] = [there.x, there.z];
        break;
      }
      throwBolt(w, foe, from, lob(from, to, lasts, 9), {
        kind: "leviathan-spit", damage: 14, r: 0.32, weight: 9, lasts: 3, health: 14, push: 3,
        leaves: { kind: "leviathan-oil", by: foe.id, r: 1.3, warn: 0.35, lasts: 5, damage: 8, every: 0.8 },
      });
    });
  },
};
export const FALLEN = { hw: 7, hd: 1.2, slides: 5, tall: 1.4 } as const;
/** Just short of him, and across the deck so that both ends hang into the water: straight before it, or, where the deck is long that way, at right angles. */
function whereItFalls(w: World, foe: Leviathan): Spot & { turn: number } {
  const { hero } = w;
  const place = (turn: number, short: number): Spot & { turn: number } => ({ ...ahead({ ...hero, heading: turn }, -short), y: foe.y, turn });
  const isAcross = (at: Spot & { turn: number }): boolean => [-1, 1].every((side) => {
    const end = ahead({ ...at, heading: at.turn }, 0, side * (FALLEN.hw + 1.1));
    return footing(w, end, 0) === null;
  });
  const before = place(foe.heading, Math.min(2.2, gapTo(w, foe) - 3.4));
  if (isAcross(before)) return before;
  // Of both ways the one that keeps further from its own neck.
  const from = ({ x, z, turn }: Spot & { turn: number }): number => {
    const front = (foe.x - x) * Math.sin(turn) + (foe.z - z) * Math.cos(turn);
    return Math.max(-front, front - FALLEN.slides, 0);
  };
  const others = [-1, 1].map((side) => place(foe.heading + (side * Math.PI) / 2, 2.2)).filter((at) => isAcross(at) && holds(w, at.x, at.z, hero.y));
  return others.sort((a, b) => from(b) - from(a))[0] ?? before;
}
const coil: Attack<Own> = {
  seconds: ACTS.coil.seconds, warn: WHEN.coil.falls, may: isDue("coil"), near: NEAR.coil!,
  step(w, foe, at, dt) {
    const { locks, falls, slides, sinks } = WHEN.coil;
    const { own } = foe;
    if (at <= dt) aims(foe, aside(w));
    if (at < locks) face(foe, headingTo(foe, w.hero), dt, 0.14);
    if (passes(at - dt, dt, locks)) {
      const { turn, ...there } = whereItFalls(w, foe);
      own.coil = { ...there, y: foe.y, turn, t: at };
      layZone(w, foe, there, { kind: "leviathan-coil", hw: FALLEN.hw, hd: FALLEN.hd, turn, warn: falls - locks, lasts: sinks - falls + 0.15, damage: 18, push: 4, tall: FALLEN.tall });
    }
    if (passes(at - dt, dt, falls)) blow(w, foe, own.coil ?? foe);
    const lying = w.zones.find((zone) => zone.kind === "leviathan-coil" && zone.by === foe.id);
    if (!lying) return;
    const fast = at >= slides && at < sinks ? FALLEN.slides / (sinks - slides) : 0;
    [lying.vx, lying.vz] = [Math.sin(lying.turn!) * fast, Math.cos(lying.turn!) * fast];
    if (own.coil) [own.coil.x, own.coil.z] = [lying.x, lying.z];
    if (at >= falls && at < sinks) shovesHim(w, { ...lying, turn: lying.turn! }, fast, dt);
  },
};
/** What lies there is solid: whoever runs at it goes over it, and whoever does not is pushed along before it. */
export function shovesHim(w: World, coil: Spot & { turn: number }, fast: number, dt: number): void {
  const { hero } = w;
  if (hero.leap || w.over) return;
  const [sin, cos] = [Math.sin(coil.turn), Math.cos(coil.turn)];
  const [dx, dz] = [hero.x - coil.x, hero.z - coil.z];
  const [front, left] = [dx * sin + dz * cos, dx * cos - dz * sin];
  if (Math.abs(left) > FALLEN.hw + 0.4 || Math.abs(hero.y - coil.y) > FALLEN.tall) return;
  const side = front < -0.2 ? -1 : 1;
  const least = FALLEN.hd + 0.3;
  const vaults = (beyond: number): boolean => {
    const over = coil.turn + (side > 0 ? Math.PI : 0);
    const far = side * front + beyond - side * fast * VAULT.lasts;
    return vault(w, over, far);
  };
  const towards = -side * (hero.vx * sin + hero.vz * cos);
  if (hero.snared === 0 && towards > 2 && side * front < least + 0.95 && vaults(least + 0.5)) return;
  if (side * front >= least) return;
  // Pushed, but never thrown: he is let go of only where there is no more floor, and then he goes over it as well.
  const step = Math.min(least - side * front, 9 * dt) * side;
  const there = { x: hero.x + sin * step, y: hero.y, z: hero.z + cos * step };
  const reach = side * (TUNE_HIM + Math.abs(step));
  if (holds(w, hero.x + sin * reach, hero.z + cos * reach, hero.y) && isClear(w, [hero.x, hero.y + 0.6, hero.z], [hero.x + sin * reach, hero.y + 0.6, hero.z + cos * reach])) [hero.x, hero.z] = [there.x, there.z];
  else vaults(least + 0.4);
}
/** Half as wide as he is. */
const TUNE_HIM = 0.32;
/** No attack either: he sees it whole for the first time. The first half of it goes by while it still rises. */
const arrive: Attack<Own> = {
  seconds: ACTS.arrive.seconds - ACTS.rise.seconds, warn: 0, may: () => false,
  step(w, foe, at, dt) {
    face(foe, headingTo(foe, w.hero), dt, 0.05);
    if (passes(at - dt, dt, WHEN.arrive.roars - ACTS.rise.seconds)) blow(w, foe, headOf(foe, HEAD.mouth));
  },
};
/** At each mark something of it breaks, and it is angrier than before. */
const rage: Attack<Own> = {
  seconds: ACTS.rage.seconds, warn: 0, may: () => false,
  step(w, foe, at, dt) {
    const { own } = foe;
    face(foe, headingTo(foe, w.hero), dt, 0.05);
    own.worn = Math.max(own.worn, own.phase - 1 + smooth(WHEN.rage.breaks, WHEN.rage.breaks + 0.5, at));
    aims(foe, aimOf(foe.way));
    if (passes(at - dt, dt, WHEN.rage.roars)) blow(w, foe, headOf(foe, HEAD.mouth));
  },
};
/** No attack: it changes its place. */
const dive: Attack<Own> = {
  seconds: ACTS.dive.seconds, warn: 0, weight: 40, may: (_, { own }) => own.stays >= 2 && own.spots.length > 1,
  step(w, foe, at) {
    if (at >= ACTS.dive.seconds) comesUp(w, foe);
  },
};

const surface: Attack<Own> = {
  seconds: ACTS.rise.seconds, warn: 0, may: () => false,
  step(w, foe, at, dt) {
    if (passes(at - dt, dt, 0.32)) w.events.push({ kind: "own", what: "leviathan-up", x: foe.x, y: foe.y, z: foe.z });
    if (at > 1.2) face(foe, headingTo(foe, w.hero), dt, 0.05);
  },
};

// ---------- Its coils on the deck ----------

const PIECES: Readonly<Record<string, Piece>> = { "coil-left": { health: 110 }, "coil-right": { health: 110 } };
const GRIPS = Object.keys(PIECES);
/** Seconds until another loop of its body takes the place of one that was torn off, and what that one stands. */
const AGAIN = { after: 13, health: 80 } as const;
/** A loop out of the water, over the edge of the deck and back: to its left, up from the deck, and in over the deck. */
const LOOP: Knots = [[-2, -4.6, -1.3], [-1.85, -2.2, -1.25], [-1.6, -0.35, -0.75], [0, 0.72, 0.35], [1.6, -0.35, -0.75], [1.85, -2.2, -1.25], [2, -4.6, -1.3]];
export const LOOP_WIDE = 0.52;
const HOLD = spineThrough(LOOP, () => [0, -0.6, 0.35]);
/** The curve of a coil, for its picture: its middle carries the joint of amber. */
export const loopAt = (share: number) => HOLD.at(HOLD.long * share);
/** Where that joint is, told as the loop is. */
export const JOINT_AT: Vec = [0, 1.12, 0.62];
/** How deep below its place a coil still is. */
export const sunkBy = ({ up }: Grip): number => (1 - up) * 3.4;
function moveGrips(foe: Leviathan, dt: number): void {
  const { own } = foe;
  own.grips.forEach((grip, i) => {
    const name = GRIPS[i]!;
    const holds_ = hasPiece(foe, name) && own.shown && own.form === 0 && !isBetween(foe) && foe.attack !== "arrive";
    grip.up = clamp(grip.up + (holds_ ? dt / 0.7 : -dt / 0.5), 0, 1);
    grip.gone = hasPiece(foe, name) ? 0 : grip.gone + dt;
    if (own.form === 0 && !isBetween(foe) && grip.gone > AGAIN.after) own.pieces[name] = AGAIN.health;
  });
}
function gripVolumes(foe: Leviathan): Volume[] {
  return foe.own.grips.flatMap((grip, i): Volume[] => {
    const name = GRIPS[i]!;
    if (!hasPiece(foe, name) || grip.up < 0.6) return [];
    const at = ([x, y, z]: Vec): Spot => ahead({ ...grip, heading: grip.turn }, z, x, y - sunkBy(grip));
    return [{ ...at(JOINT_AT), r: 0.42, weak: true, piece: name }, ...[0.36, 0.43, 0.57, 0.64].map((share) => ({ ...at(loopAt(share).p), r: LOOP_WIDE }))];
  });
}

const plan: BossPlan<Own> = {
  attacks: { bite, breath, wave, spit, coil, dive, surface, arrive, rage }, keeps: 8, pause: [0.9, 0.55], falters: 220, hide: 0.4, turns: 0.05, pieces: PIECES,
  // Angrier, it goes below at once.
  changes(w, foe) {
    foe.own.stays = Math.max(foe.own.stays, 1);
    strikeUp(w, foe, "rage");
  },
};
const COUNTS = new Set(["bite", "breath", "wave", "spit", "coil"]);
const DEEPEST = 80;
/** What a shot counts while it rages. */
const DULL = 0.15;
/** How much faster it breathes and sways from mark to mark. */
const HASTE = [1, 1.35, 1.65];

/** Whether it is on the ground: in its second form, or on its way there. */
export const isCrawling = ({ own }: Leviathan): boolean => own.form > 0 || own.pours !== null;
function doing(foe: Leviathan): Doing {
  if (isCrawling(foe)) return crawlDoing(foe);
  if (foe.attack === "surface") return { act: "surface", t: foe.at };
  if (foe.mood === "held") return { act: "stagger", t: 1.6 };
  if (!foe.own.shown && foe.mood === "rise") return { act: "arrive", t: foe.t };
  if (foe.attack === "arrive") return { act: "arrive", t: foe.at + ACTS.rise.seconds };
  // Its idle keeps to the clock of the rules, so that a shot meets it where it is seen.
  if (foe.attack === null && foe.mood === "chase") return { act: "idle", t: foe.t * HASTE[foe.own.phase]! };
  return bossDoing(foe);
}

/** The head is met by the largest ball, because that is where one looks as long as nothing is bare; where the neck is thicker than its own it has two side by side. */
const [SKULL, NECK] = [0.56, 0.54];
/** Balls down its neck as far as it is above the water, its head, and its pouch while that is not hidden. */
function volumes(foe: Leviathan): Volume[] {
  if (isCrawling(foe)) return crawlVolumes(foe);
  const stance = stanceOf(foe);
  const spine = spineOf(stance);
  const list: Volume[] = [];
  const joint = stance.knots[6];
  const put = (p: Vec, r: number, weak = false): void => {
    if (p[1] > -0.3) list.push({ ...outside(foe, p), r, ...(weak && { weak }) });
  };
  put(plus(joint, byHead(stance.head, plus(HEAD.pouch, sagOf(stance)))), 0.44 * stance.pouch, stance.weak >= BARE);
  put(plus(joint, byHead(stance.head, HEAD.skull)), SKULL);
  put(plus(joint, byHead(stance.head, HEAD.snout)), 0.28);
  for (let down = 0.5; down < 13; down += 0.62) {
    const { p, left } = spine.at(down);
    if (p[1] < -1.5) break;
    const wide = 0.47 + Math.min(0.2, down * 0.04);
    if (wide <= NECK) put(p, wide);
    else for (const side of [-1, 1]) put(plus(p, left, side * (wide - NECK)), NECK);
  }
  return [...list, ...gripVolumes(foe)];
}

/**
 * No blow carries it past half of a bar before it has shown what changes there: it stops at the mark, tears itself loose from
 * whatever held it, and is hard to hurt until it has raged.
 */
function atMark(foe: Leviathan, points: number): number {
  const { marks, health } = barOf(foe);
  const mark = marks[foe.own.phase];
  if (foe.attack === "rage") return points * DULL;
  if (mark === undefined || foe.health - points > mark * health) return points;
  if (foe.mood === "stagger") foe.t = Math.max(foe.t, (foe.own.dazed ?? tuneOf(foe).stagger) - 0.35);
  return foe.health > mark * health ? foe.health - mark * health : points * DULL;
}

const TUNE = { ...PLAIN, radius: 1, weakRadius: 0.44, faces: 1 as const, health: 780, speed: 0, rise: ACTS.rise.seconds, stagger: ACTS.stagger.seconds, tall: 6, heavy: true, rooted: true };
const MARKS = [0.5] as const;
const BARS: readonly Bar[] = [
  { title: "The Leviathan", health: TUNE.health, marks: MARKS },
  { title: "The Beached Leviathan", health: 900, marks: [0.5], secret: true, plan: beached, tune: { ...TUNE, health: 900, speed: 4.1, tall: 3.6, rooted: false } },
];
export const leviathan: FoeKind = {
  tune: TUNE,
  shapes,
  boss: { title: BARS[0]!.title, marks: MARKS, ends: 5.6, plan, bars: BARS, turned: (_, foe: Leviathan) => beaches(foe) },
  starts(w, foe: Leviathan, given) {
    const { spots, water, grips, basin } = given;
    const here = { x: foe.x, y: foe.y, z: foe.z };
    const besides = [4.5, -4.5].map((left) => ahead(foe, -0.6, left)).filter(({ x, y, z }) => holds(w, x, z, y));
    const holding = Array.isArray(grips) ? (grips as (Spot & { turn: number })[]) : [3.4, -3.4].map((left) => ({ ...ahead(foe, 0.6, left), turn: foe.heading }));
    foe.own = {
      ...bossOwn(given, PIECES), spots: Array.isArray(spots) && spots.length ? (spots as Spot[]).map(({ x, y, z }) => ({ x, y: y ?? here.y, z })) : [here, ...besides],
      spot: 0, stays: 0, had: {}, water: typeof water === "number" ? water : 0, trail: [], coil: null, gap: 0, shown: false, worn: 0,
      grips: holding.map((at) => ({ ...at, up: 0, gone: 0 })),
      way: [], come: 0, at: null, basin: (basin as Basin | undefined) ?? null, pours: null, look: 0, aim: 1, rush: 0, hook: null, swing: 0, calm: 0,
    };
    crawlers.delete(foe.id);
    // For trials of its second form alone.
    if (foe.own.only === null || !(foe.own.only in beached.attacks)) return;
    Object.assign(foe.own, { form: 1, shown: true, pieces: {}, shows: 1.4 });
    foe.health = BARS[1]!.health;
    moodOf(foe, "rest");
    beaches(foe);
  },
  think(w, foe: Leviathan, dt) {
    const { own } = foe;
    const { x, y, z } = w.hero;
    if (w.hero.on) own.trail.unshift({ x, y, z });
    if (own.trail.length > 60) own.trail.pop();
    moveGrips(foe, dt);
    if (own.coil && (own.coil.t += dt) > WHEN.coil.gone) own.coil = null;
    if (isCrawling(foe)) return crawl(w, foe, dt);
    if (foe.attack !== "rage" && own.worn < own.phase) {
      own.worn = Math.min(own.phase, own.worn + dt * 2);
      aims(foe, aimOf(foe.way));
    }
    if (!own.shown && foe.mood === "rise" && passes(foe.t - dt, dt, WHEN.arrive.up)) w.events.push({ kind: "own", what: "leviathan-up", x: foe.x, y: foe.y, z: foe.z });
    if (foe.mood === "chase" && foe.attack === null && !own.shown) {
      own.shown = true;
      strikeUp(w, foe, "arrive");
    }
    const { attack } = foe;
    bossMind(w, foe, dt);
    if (attack !== null && foe.attack === null && foe.mood === "chase" && COUNTS.has(attack)) [own.stays, own.had[attack]] = [own.stays + 1, (own.had[attack] ?? 0) + 1];
  },
  doing: (foe: Leviathan) => doing(foe),
  takes(w, foe: Leviathan, blown) {
    // So big a body: no single shot goes deeper than this.
    const hit = blown.by === "shot" ? { ...blown, points: Math.min(DEEPEST, blown.points) } : blown;
    if (isCrawling(foe)) return atMark(foe, crawlTakes(w, foe, hit));
    // Below the water no torn coil brings it up: it goes on to where it was going.
    const { attack, at } = foe;
    const below = (attack === "dive" && at > 0.4) || (attack === "surface" && at < 0.9);
    const points = bossTakes(w, foe, hit);
    if (below && foe.mood === "stagger") {
      [foe.attack, foe.at, foe.own.dazed] = [attack, at, null];
      moodOf(foe, "chase");
    } else if (foe.mood === "stagger" && foe.t === 0) breaksOff(w, foe);
    return atMark(foe, points);
  },
  volumes: (foe: Leviathan) => volumes(foe),
  danger: (foe: Leviathan) => (isCrawling(foe) ? crawlDanger(foe) : ["dive", "surface", "arrive", "rage"].includes(foe.attack ?? "") ? null : bossDanger(foe)),
};
