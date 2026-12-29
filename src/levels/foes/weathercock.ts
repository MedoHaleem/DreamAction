import { castRay, footing } from "../ground";
import { deal } from "../blows";
import { gapTo, go, mayAttack, wayTo } from "../minds";
import { ahead, clamp, type Foe, type FoeKind, headingTo, hurt, leadOn, moodOf, passes, PLAIN, sees, smooth, type Spot, tell, turnTo, type World } from "../world";
import { shapes } from "./weathercock-shapes";

/**
 * The Weathercock: an iron bird on one leg, with an arrow through it. It swings round, its arrow comes to rest with a clank, and that is
 * where it runs, straight on past whoever has stepped aside. A wall holds it by its arrow and it hangs there upside down; an open edge
 * does not hold it at all; and where there is neither it spins itself out on its spike. Whoever stays right beside it is swept away.
 * Iron as thick as its own no shot stops; but its breast has two lids, and they
 * fly open as its run or its sweep ends and shut again once it has collected itself. That is when the amber can be hit.
 *
 * What a level may say in `own` of an arrival:
 * - `wind`: the wind that turns its arrow. `way` is the heading towards which it blows, `force` 0 to 1. Either `{ way, force }`, or a
 *   function of the world that gives it (or null) anew in every step, as `wind: (w) => ({ way: -Math.PI / 2, force: w.own.wind.sign })`:
 *   given the sign of a gust and not the gust, it creaks round before it blows. It gets to windward of him, its arrow is drawn after the
 *   wind by up to half a radian and more, and it runs further. Without wind it turns by itself, to him.
 * - `holds: true`: no edge takes it. It claws itself fast on the brink and sways there with its breast open: for a champion.
 *
 * It goes over an edge only where the floor it leaves is `open`. At any other edge, and at walls lower than its arrow (a metre), it
 * sways on the brink instead. It runs `CHARGE.past` metres further than he stood, so an edge must be nearer behind him than that.
 * A lower floor catches it: that costs it 16 points for every metre after the first.
 * What a level may read: `foe.own.how` is `stuck`, `brink` or `over` while it is so and `foe.own.at` the seconds of it; `foe.own.wall` is
 * the name of the wall that holds it. If the level takes that wall away it comes loose, and if the floor goes under it, it falls.
 */
export const CHARGE = {
  from: 2.7, to: 10.5,
  /** Its arrow comes to rest at `locks`, and it sets off at `warns`. */
  locks: 0.84, warns: 1.25,
  fast: 10, most: 13, past: 3.6, damage: 14, push: 8,
  /** Its arrow's tip before its leg, how high it lies, and half of how wide a strip it runs over, he included. */
  tip: 0.96, up: 1.01, half: 0.6, depth: 0.16,
} as const;
export const WHIRL = { from: 2.15, warns: 0.85, lasts: 0.5, turns: 1.5, reach: 1.32, damage: 10, push: 7, rests: 1.2 } as const;
/** Seconds: held by a wall, `frees` being when it wrenches itself out; swaying on a brink; spinning itself out; and its last seconds in the air. */
export const HELD = { stuck: 2.7, frees: 2.3, brink: 1.9, spin: 1.6, turns: 1.05, over: 1.7 } as const;
const GUST = { draws: 0.55, creeps: 0.5, further: 1.6 } as const;
/** What a shot on its iron is worth. */
const IRON = 0.65;

export interface Wind { way: number; force: number }
export interface CockOwn {
  wind: Wind | null | ((w: World) => Wind | null);
  holds: boolean;
  /** Whether its warning or its blow is the sweep and not the run. */
  whirls: boolean;
  /** What has become of its run, and for how long. */
  how: "stuck" | "brink" | "over" | null;
  at: number;
  /** The name of the wall that holds it, and where its tip went in. */
  wall: string | null;
  tip: Spot;
  /** The way it looked as something began, and how far it turns in it. */
  line: number;
  turns: number;
  /** Metres it has come in this run, how far it means to go, and how fast it went last. */
  ran: number;
  run: number;
  /** Whether it rests from a run, and so spins. */
  spins: boolean;
  /** How far its lids are shut, 0 to 1. */
  shut: number;
  /** Seconds until it may run again, and for which it has not come along. */
  waits: number;
  slow: number;
  /** From how high it fell. */
  fell: number;
}
type Cock = Foe<CockOwn>;

const say = (w: World, what: string, at: Spot, loud = 1): void => void w.events.push({ kind: "own", what: `weathercock-${what}`, x: at.x, y: at.y, z: at.z, loud });
export function windOn(w: World, { own }: Cock): Wind {
  const wind = typeof own.wind === "function" ? own.wind(w) : own.wind;
  return wind ? { way: wind.way, force: clamp(wind.force, 0, 1) } : { way: 0, force: 0 };
}
/** Where its arrow would come to rest now: on him, or as far towards the wind's way as the wind draws it. */
function restsAt(w: World, foe: Cock, at: Spot = w.hero): number {
  const { way, force } = windOn(w, foe);
  const to = headingTo(foe, at);
  return to + clamp(turnTo(to, way), -GUST.draws * force, GUST.draws * force);
}
const isFloor = (w: World, foe: Foe, at: Spot): boolean => (footing(w, { x: at.x, y: foe.y, z: at.z }, 0.6)?.y ?? -Infinity) >= foe.y - 0.6;
/** Room for a run: floor under its first steps, and nothing right before its arrow. */
function hasRoom(w: World, foe: Foe, way: number): boolean {
  const from = { ...foe, heading: way };
  return [0.8, 1.6, 2.2].every((far) => isFloor(w, foe, ahead(from, far)))
    && [0.5, CHARGE.up].every((up) => castRay(w, [foe.x, foe.y + up, foe.z], [Math.sin(way), 0, Math.cos(way)], 2.4, { solid: true, floors: false }).what === null);
}

function falls(w: World, foe: Cock, how: NonNullable<CockOwn["how"]>): void {
  Object.assign(foe.own, { how, at: 0, line: foe.heading });
  moodOf(foe, "stagger");
  say(w, { stuck: "sticks", brink: "sways", over: "over" }[how], how === "stuck" ? foe.own.tip : ahead(foe, 0.3), 1.3);
}

function chase(w: World, foe: Cock, dt: number): void {
  const { hero } = w;
  const { own } = foe;
  const gap = gapTo(w, foe);
  const to = headingTo(foe, hero);
  const way = wayTo(w, foe);
  const { way: blows, force } = windOn(w, foe);
  const straight = foe.lost === 0 && Math.abs(turnTo(way, to)) < 0.3;
  const aims = straight ? restsAt(w, foe) : way;
  foe.heading += clamp(turnTo(foe.heading, aims) * 6, -4.5, 4.5) * dt;
  if (foe.t > 0.45 && mayAttack(w, foe) && Math.abs(hero.y - foe.y) < 1.6 && sees(w, foe, hero)) {
    const sweeps = gap < WHIRL.from;
    if (sweeps || (own.waits <= 0 && gap > CHARGE.from && gap < CHARGE.to && hasRoom(w, foe, aims))) {
      Object.assign(own, { whirls: sweeps, line: foe.heading, ran: 0 });
      moodOf(foe, "windup");
      tell(w, "windup", foe);
      return;
    }
  }
  if (!straight) return go(foe, way, 1);
  own.slow = foe.t > 0.4 && Math.hypot(foe.pace.ahead, foe.pace.left) < weathercock.tune.speed * 0.2 ? own.slow + dt : 0;
  // It gets to windward of him, where the wind throws it at him; else it goes on the way it went, and turns back where it does not get on.
  if (force > 0.2 && Math.abs(turnTo(to, blows)) > 0.35) foe.side = turnTo(to, blows) > 0 ? -1 : 1;
  else if (own.slow > 0.25) [foe.side, own.slow] = [-foe.side as 1 | -1, 0];
  const { ring } = weathercock.tune;
  const inward = gap < CHARGE.from ? (own.waits > 0 ? -0.8 : 0.8) : clamp((gap - ring) * 0.8, -0.5, 1);
  go(foe, to, inward, 0.8 * foe.side * (1 - Math.abs(inward) * 0.6));
}

/** Its arrow swings past him and back, each time less, as a vane does; then it rests, and only the wind still moves it. */
function aim(w: World, foe: Cock, dt: number): void {
  const { own, t } = foe;
  if (t < CHARGE.locks) {
    const line = restsAt(w, foe, leadOn(w, 0.5, 0.7));
    const off = turnTo(line, own.line);
    const calm = Math.exp(-4.6 * t) * (1 - smooth(CHARGE.locks - 0.16, CHARGE.locks, t));
    foe.heading = line + calm * (off * Math.cos(13 * t) + 1.1 * foe.side * Math.sin(13 * t));
    return;
  }
  const { way, force } = windOn(w, foe);
  if (passes(t - dt, dt, CHARGE.locks) || own.run === 0) {
    own.run = Math.min(CHARGE.most, gapTo(w, foe) + CHARGE.past + GUST.further * force);
    say(w, "clank", ahead(foe, 0.9, 0, CHARGE.up));
  }
  if (t < CHARGE.warns - 0.15) foe.heading += clamp(turnTo(foe.heading, way), -GUST.creeps, GUST.creeps) * force * dt;
  if (t < CHARGE.warns) return;
  moodOf(foe, "lunge");
  tell(w, "lunge", foe);
}

function charge(w: World, foe: Cock, dt: number): void {
  const { hero } = w;
  const { own, heading, t } = foe;
  const { fast, tip, up, half } = CHARGE;
  own.ran += Math.max(0, foe.pace.ahead) * dt * (t > dt ? 1 : 0);
  const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
  const next = fast * dt;
  // Its arrow first.
  for (const left of [0, 0.18, -0.18]) {
    const from = ahead(foe, 0, left, up);
    const { far, what } = castRay(w, [from.x, from.y, from.z], [sin, 0, cos], tip + next, { solid: true, floors: false });
    if (!what) continue;
    Object.assign(own, { wall: what.id ?? null, tip: ahead(foe, far, 0, up) });
    return falls(w, foe, "stuck");
  }
  const edge = foe.on !== null && !isFloor(w, foe, ahead(foe, next + 0.12));
  if (edge && foe.on!.open && !own.holds) {
    own.fell = foe.y;
    falls(w, foe, "over");
    Object.assign(foe, { on: null, vy: 1.5 });
    return go(foe, heading, 1, 0, fast * 0.75);
  }
  if (edge) return falls(w, foe, "brink");
  // Something low that its arrow passes over holds it: there the run is over.
  const held = t > 0.2 && foe.pace.ahead < fast * 0.4;
  go(foe, heading, smooth(-0.05, 0.13, t), 0, fast);
  const [dx, dz] = [hero.x - foe.x, hero.z - foe.z];
  const [forth, aside] = [dx * sin + dz * cos, dx * cos - dz * sin];
  if (!foe.struck && forth > -0.5 && forth < tip + 0.3 && Math.abs(aside) < half && Math.abs(hero.y - foe.y) < 1.4) foe.struck = hurt(w, CHARGE.damage, foe, CHARGE.push);
  if (!held && own.ran < own.run && t < 2.4) return;
  // Round once and as much more as it takes to look at him again.
  Object.assign(own, { spins: true, line: heading, turns: turnTo(heading, headingTo(foe, hero)) + Math.PI * 2 * foe.side });
  foe.rests = HELD.spin;
  moodOf(foe, "rest");
  say(w, "spins", foe);
}

/** The whole arrow goes round, tip and feathers. */
function sweep(w: World, foe: Cock): void {
  const { own, t } = foe;
  const { hero } = w;
  foe.heading = own.line + foe.side * WHIRL.turns * Math.PI * 2 * smooth(-0.06, WHIRL.lasts + 0.04, t);
  const off = Math.abs(Math.sin(turnTo(foe.heading, headingTo(foe, hero))));
  if (!foe.struck && t > 0.05 && off < 0.6 && gapTo(w, foe) < WHIRL.reach && Math.abs(hero.y - foe.y) < 1.4) foe.struck = hurt(w, WHIRL.damage, foe, WHIRL.push);
  if (t < WHIRL.lasts) return;
  own.spins = false;
  foe.rests = WHIRL.rests;
  moodOf(foe, "rest");
}

/** How far it swings about its tip while a wall holds it, in radians. */
export const swaysAt = (t: number): number => 0.5 * Math.sin((t - 0.15) * 3.6) * smooth(0.15, 0.7, t) * (1 - smooth(HELD.frees - 0.35, HELD.frees, t));

/** Held by a wall, on a brink, or in the air. */
function endsUp(w: World, foe: Cock, dt: number): void {
  const { own } = foe;
  const was = own.at;
  const t = (own.at += dt);
  if (foe.mood !== "stagger") moodOf(foe, "stagger");
  if (own.how === "over") {
    if (foe.on) {
      const drop = own.fell - foe.y;
      own.how = null;
      moodOf(foe, "chase");
      if (drop < 1.2) return;
      say(w, "crashes", foe, 1.5);
      if (deal(w, foe, "scald", { points: (drop - 1) * 16 }).ended) return;
      [own.spins, foe.rests] = [false, WHIRL.rests + 0.4];
      moodOf(foe, "rest");
      return;
    }
    // For a moment it runs on as if there were something under it.
    if (t < 0.34) foe.vy = Math.max(foe.vy, 0.3);
    return go(foe, own.line, 1 - smooth(0.2, 1, t), 0, CHARGE.fast * 0.62);
  }
  if (own.how === "stuck") {
    if (own.wall !== null && w.off.has(own.wall)) [own.wall, own.at] = [null, Math.max(t, HELD.frees)];
    if (passes(was, own.at - was, HELD.frees)) say(w, "frees", own.tip);
    if (t < HELD.frees) {
      // Its tip stays where it went in, and all of it swings about that.
      foe.heading = own.line + swaysAt(t);
      const arm = CHARGE.tip - CHARGE.depth;
      const [x, z] = [own.tip.x - Math.sin(foe.heading) * arm, own.tip.z - Math.cos(foe.heading) * arm];
      if (dt > 0) [foe.vx, foe.vz] = [clamp((x - foe.x) / dt, -9, 9), clamp((z - foe.z) / dt, -9, 9)];
    } else go(foe, foe.heading, -1 + smooth(HELD.frees + 0.1, HELD.stuck, t), 0, 4);
    if (t < HELD.stuck) return;
  } else if (t < HELD.brink) return t > HELD.brink - 0.4 && foe.on ? go(foe, own.line, -0.6) : undefined;
  Object.assign(own, { how: null, wall: null, waits: 0.5 });
  moodOf(foe, "chase");
}

export const weathercock: FoeKind = {
  says: "It charges wherever its arrow locks — step aside, then shoot its open breast as it spins out.",
  tune: {
    ...PLAIN, tall: 1.9, radius: 0.42, weakRadius: 0.15, faces: 1, health: 150, speed: 3.5, rise: 1.25,
    near: CHARGE.to, ring: 5.4, windup: CHARGE.warns, lunge: 1, lungeSpeed: CHARGE.fast, reach: CHARGE.tip + 0.3, stops: 0, damage: CHARGE.damage, rest: HELD.spin, flinch: 0.28, stagger: 0.9, kick: 0.8, heavy: true,
  },
  shapes,
  starts(_, foe: Cock, own) {
    foe.own = {
      wind: (own.wind as CockOwn["wind"] | undefined) ?? null, holds: own.holds === true, whirls: false, how: null, at: 0, wall: null, tip: { x: 0, y: 0, z: 0 },
      line: foe.heading, turns: 0, ran: 0, run: 0, spins: false, shut: 1, waits: 0.3, slow: 0, fell: foe.y,
    } satisfies CockOwn;
  },
  takes: (_, __, { points, weak, by }) => (weak || by !== "shot" ? points : points * IRON),
  veils: ({ own }: Cock) => own.shut > 0.6,
  danger({ mood, t, own }: Cock) {
    if (mood === "windup") return own.whirls ? WHIRL.warns + 0.05 - t : CHARGE.warns + 0.1 - t;
    return mood === "lunge" ? (own.whirls && t > 0.3 ? null : 0) : null;
  },
  think(w, foe: Cock, dt) {
    const { own, mood, t } = foe;
    const { tune } = weathercock;
    [foe.vx, foe.vz] = [0, 0];
    own.waits = Math.max(0, own.waits - dt);
    const shuts = own.how === null && mood !== "rest" && mood !== "stagger";
    own.shut = clamp(own.shut + (shuts ? dt / 0.3 : -dt / 0.2), 0, 1);
    if (own.how === null && !foe.on && mood !== "rise" && foe.vy < -2.5) {
      own.fell = foe.y;
      falls(w, foe, "over");
    }
    if (own.how !== null) return endsUp(w, foe, dt);
    switch (mood) {
      case "rise": return t >= tune.rise ? moodOf(foe, "chase") : undefined;
      case "chase":
        own.run = 0;
        return chase(w, foe, dt);
      case "windup":
        if (!own.whirls) return aim(w, foe, dt);
        // It winds itself up the other way.
        foe.heading = own.line - foe.side * 0.9 * smooth(0, WHIRL.warns * 0.6, t);
        if (t < WHIRL.warns) return;
        own.line = foe.heading;
        moodOf(foe, "lunge");
        tell(w, "lunge", foe);
        return;
      case "lunge": return own.whirls ? sweep(w, foe) : charge(w, foe, dt);
      case "rest":
        if (own.spins) {
          const k = clamp(t / HELD.turns, 0, 1);
          foe.heading = own.line + own.turns * (1 - (1 - k) ** 2.4);
          go(foe, own.line, 1 - smooth(0, 0.34, t), 0, CHARGE.fast * 0.7);
        }
        if (t < foe.rests) return;
        [own.waits, own.spins] = [0.5, false];
        return moodOf(foe, "chase");
      case "flinch": return t >= tune.flinch ? moodOf(foe, "chase") : undefined;
      case "stagger": return t >= tune.stagger ? moodOf(foe, "chase") : undefined;
    }
  },
  doing(foe: Cock) {
    const { mood, t, own, pace } = foe;
    if (own.how !== null) return { act: own.how, t: own.at };
    switch (mood) {
      case "held": return { act: "idle", t: null };
      case "chase": return { act: Math.hypot(pace.ahead, pace.left) > 0.4 ? "walk" : "idle", t: null };
      case "windup": return { act: own.whirls ? "coil" : "windup", t };
      case "lunge": return own.whirls ? { act: "whirl", t } : { act: "charge", t: null };
      case "rest": return { act: own.spins ? "spin" : "rest", t };
      default: return { act: mood, t };
    }
  },
};
