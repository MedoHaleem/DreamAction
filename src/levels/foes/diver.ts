import { face, gapTo, go, isMoving, mayAttack, wayTo } from "../minds";
import { drawIn, flatGap, type Foe, type FoeKind, headingTo, hurt, isClear, leadOn, moodOf, PLAIN, sees, STEP, tell, turnTo, type World } from "../world";
import { comesHome, DIVER, flies, goesHome, handOf, hasGround, type Hook, meets, sits, thrown, tug, wayOf } from "./diver-hook";
import { shapes } from "./diver-shapes";

/**
 * The Diver: somebody let him down on a rope, and nobody pulled him up; now he does it to others. He stands far off, swings a
 * grappling hook over his head for a second and throws it straight along a line that is to be seen on the floor. Whom it catches he
 * hauls in, hand over hand, out of any cover, and has a fist for whoever arrives. A dive aside tears the hook out in the first second;
 * after that only a hit at the window of his helmet does, which is alight while he pulls, and he drops to his knees with it. A hook that meets a wall, a post or
 * a rail sits fast: then he hangs on a tight rope for two seconds, alight, and cannot leave. So whoever steps behind a post while it
 * swings has him, and so has everybody who dodges with a wall at his back. He never pulls anybody over an edge.
 *
 * An arrival's `own` may say:
 * - `health: 260`: a champion, who can stand more; 180 when left out.
 * - `waits: 9`: stands there and looks, until the banisher is so near or a shot meets him.
 * - `holds: true`: does not leave the place where he arrived by more than 2 m, and throws from there.
 * - `rope: 9`: how far he throws, for places where he may not reach everything; 12.5 m when left out, which is also the most.
 * What dazzles him, such as the beam of a lighthouse, is `stun(foe, seconds)` of `night-terror.ts`: he lets go of everything, holds
 * a glove before his window, and stands there. To dazzle him only when no post is between: ask `sees(w, foe, lamp)` before.
 */

const { swing: SWING, throw: THROW, haul: HAUL, stuck: STUCK, reel: REEL, fist: FIST } = DIVER;
/** `pause`: seconds between two throws. Nearer than `least` he does not throw, and nearer than `close` he strikes. `dull` is what a shot at wet canvas and lead is worth; at the window it is worth `dark` or `lit`, as the window is. */
const MIND = { pause: 1.3, least: 3, close: 1.75, leash: 2, dull: 0.7, dark: 0.5, lit: 1.4 } as const;

export interface Diver {
  /** What the present warning, blow or rest belongs to. */
  does: "throw" | "haul" | "stuck" | "reel" | "fist";
  hook: Hook | null;
  /** While he aims: how far down he throws, metres to him, and how long the line on the floor is. */
  pitch: number;
  gap: number;
  line: number;
  /** He has hauled somebody in, whom the fist is for. */
  grabbed: boolean;
  /** His window was hit while it counts, and seconds since it broke him, or null. */
  cracked: boolean;
  down: number | null;
  /** Seconds of the haul in which there was a wall between, and in which the rope gave no way; and whether this dive has been judged. */
  hidden: number;
  balks: number;
  dived: boolean;
  rope: number;
  waits: number | null;
  holds: boolean;
  /** Something has shone into his window. */
  dazzled: boolean;
}

const say = (w: World, what: string, at: { x: number; y: number; z: number }): void => void w.events.push({ kind: "own", what: `diver ${what}`, x: at.x, y: at.y, z: at.z });
/** Whether his window is alight, so that a hit there counts for more. */
export const isLit = ({ mood, own }: Foe<Diver>): boolean => own.down !== null || (mood === "lunge" && own.does === "haul") || (mood === "rest" && own.does === "stuck");

/** His lamp burns low as long as he has both hands for himself: then the glass is as thick as the brass. */
export const isDark = ({ mood, own }: Foe<Diver>): boolean => mood === "rise" || mood === "chase" || mood === "windup" || (mood === "lunge" && own.does !== "haul");

function begins(w: World, foe: Foe<Diver>, does: "throw" | "fist"): void {
  foe.own.does = does;
  foe.own.grabbed = foe.own.hook?.as === "holds";
  moodOf(foe, "windup");
  tell(w, "windup", foe);
}
function rests(foe: Foe<Diver>, does: Diver["does"], seconds: number): void {
  foe.own.does = does;
  foe.rests = seconds;
  moodOf(foe, "rest");
}
/** The hook slips, or has met nothing: he draws it in, and has nothing else in his hands meanwhile. */
function drawsIn(w: World, foe: Foe<Diver>, what: "slips" | "misses"): void {
  say(w, what, foe.own.hook ?? foe);
  if (foe.own.hook) comesHome(foe.own.hook, REEL.home, true);
  rests(foe, "reel", REEL.lasts);
}

/** He turns after him, a little ahead of where he runs, and also when he is behind something: that is where the hook goes then. */
function aims(w: World, foe: Foe<Diver>, dt: number): void {
  const { own } = foe;
  const { hero } = w;
  if (foe.t < SWING.aims) {
    const seconds = SWING.aims - foe.t + SWING.lasts - SWING.aims + THROW.leaves + gapTo(w, foe) / THROW.speed;
    const to = sees(w, foe, hero) ? leadOn(w, Math.min(1, seconds), SWING.lead) : hero;
    face(foe, headingTo(foe, to), dt, 0.17);
    own.gap = gapTo(w, foe);
    const hand = handOf(foe);
    own.pitch = Math.atan2(hero.y + 1.1 - hand.y, Math.max(1, own.gap - THROW.from.ahead));
  }
  own.line = THROW.from.ahead + meets(w, handOf(foe), wayOf(foe.heading, own.pitch), own.rope - THROW.from.ahead).far;
}

function throws(w: World, foe: Foe<Diver>, dt: number): void {
  const { own } = foe;
  if (!foe.struck && foe.t >= THROW.leaves) {
    foe.struck = true;
    own.hook = thrown(handOf(foe), wayOf(foe.heading, own.pitch));
    say(w, "throws", own.hook);
  }
  const { hook } = own;
  if (!hook) return;
  const met = flies(w, hook, dt);
  if (met === "him") {
    [own.does, own.hidden, own.balks, own.dived] = ["haul", 0, 0, w.hero.diving !== null];
    moodOf(foe, "lunge");
    // It hurts a little, and for a moment nothing else does.
    hurt(w, THROW.bite, hook, 0, 0.3);
    Object.assign(hook, { as: "holds", was: { x: hook.x, y: hook.y, z: hook.z } });
    w.hero.tangled = 0.1;
    say(w, "catches", w.hero);
  } else if (met === "wall") {
    hook.as = "sticks";
    say(w, "sticks", hook);
    rests(foe, "stuck", STUCK.lasts);
  } else if (met || hook.far >= own.rope - THROW.from.ahead) drawsIn(w, foe, "misses");
}

/** Whether he has got rid of the hook in this step. */
function isOff(w: World, foe: Foe<Diver>, dt: number): boolean {
  const { own } = foe;
  const { hero } = w;
  // Stand Tall tears everything off him, and nobody is hauled through the air.
  if (hero.tangled <= 0 || hero.leap || !hero.on) return true;
  own.hidden = isClear(w, [foe.x, foe.y + 1.7, foe.z], [hero.x, hero.y + 1.3, hero.z]) ? 0 : own.hidden + dt;
  if (own.hidden > 0.35 || own.balks > HAUL.balks) return true;
  if (!hero.diving) own.dived = false;
  else if (!own.dived) {
    own.dived = true;
    const to = headingTo(hero, foe);
    // Into his arms is no way out.
    if (foe.t < HAUL.loose && hero.diving.dx * Math.sin(to) + hero.diving.dz * Math.cos(to) < 0.6) return true;
  }
  return false;
}

function hauls(w: World, foe: Foe<Diver>, dt: number): void {
  const { own } = foe;
  const { hero } = w;
  if (!own.hook || isOff(w, foe, dt)) {
    hero.tangled = 0;
    w.events.push({ kind: "freed" });
    return drawsIn(w, foe, "slips");
  }
  const to = headingTo(foe, hero);
  face(foe, to, dt, 0.12);
  bound(w, foe);
  hero.slowed = Math.min(hero.slowed, HAUL.keeps);
  const gap = gapTo(w, foe);
  if (gap < HAUL.arrives) return begins(w, foe, "fist");
  if (foe.t >= HAUL.most) return drawsIn(w, foe, "slips");
  const force = tug(foe.t);
  if (hasGround(w, foe)) {
    const before = own.gap;
    // In the slow time of a dive or a card his arms are slow as well.
    drawIn(w, foe, HAUL.speed * force * (dt / STEP));
    own.gap = gap;
    own.balks = force > 0.5 && gap > before - 0.004 && !hero.diving ? own.balks + dt : Math.max(0, own.balks - dt * 0.5);
  } else {
    // At an edge the rope stays tight, and that is all.
    if (hero.kx * (foe.x - hero.x) + hero.kz * (foe.z - hero.z) > 0) [hero.kx, hero.kz] = [0, 0];
    own.balks += dt;
  }
}
/** The hook goes where he goes. */
function bound(w: World, foe: Foe<Diver>): void {
  const { hero } = w;
  const to = headingTo(hero, foe);
  if (foe.own.hook) Object.assign(foe.own.hook, { x: hero.x + Math.sin(to) * 0.24, y: hero.y + 1.12, z: hero.z + Math.cos(to) * 0.24 });
  hero.tangled = 0.1;
}

function strikes(w: World, foe: Foe<Diver>): void {
  const gap = gapTo(w, foe);
  const before = Math.abs(turnTo(foe.heading, headingTo(foe, w.hero))) < FIST.half + Math.min(0.4, 0.25 / gap);
  if (gap < FIST.reach && before && Math.abs(w.hero.y - foe.y) < 1.5 && sees(w, foe, w.hero)) hurt(w, FIST.damage, foe, FIST.push);
  if (foe.own.hook) comesHome(foe.own.hook, 0.3, false);
  say(w, "strikes", foe);
}

/** Walks up until the rope reaches, or stands; and begins what can be begun. */
function comes(w: World, foe: Foe<Diver>, dt: number): void {
  const { own } = foe;
  const { hero } = w;
  const gap = gapTo(w, foe);
  const way = wayTo(w, foe);
  const seen = foe.lost === 0;
  if (own.waits !== null) {
    foe.lost = 0;
    if (gap > own.waits || !seen) return face(foe, headingTo(foe, hero), dt, 0.02);
    own.waits = null;
    foe.t = MIND.pause;
  }
  const far = own.holds ? flatGap(foe, foe.home) : 0;
  if (own.holds) foe.lost = 0;
  face(foe, seen ? headingTo(foe, hero) : way, dt, 0.07);
  const ahead = Math.abs(turnTo(foe.heading, headingTo(foe, hero))) < 0.5;
  if (seen && ahead && mayAttack(w, foe)) {
    if (gap < MIND.close && Math.abs(hero.y - foe.y) < 1.4 && foe.t > 0.35) return begins(w, foe, "fist");
    const hand = handOf(foe);
    const clear = gap > MIND.least && gap < own.rope - 1 && isClear(w, [foe.x, foe.y + 1.7, foe.z], [hand.x, hand.y, hand.z]) && isClear(w, [hand.x, hand.y, hand.z], [hero.x, hero.y + 1.1, hero.z]);
    if (clear && foe.t > MIND.pause) return begins(w, foe, "throw");
  }
  const stands = seen && gap > MIND.least && gap < Math.min(diver.tune.ring, own.rope - 2);
  if (stands || (own.holds && far > MIND.leash && flatGap({ x: foe.x + Math.sin(way), z: foe.z + Math.cos(way) }, foe.home) > far)) return;
  if (seen && gap < MIND.close - 0.3) return;
  go(foe, way, 1);
}

export const diver: FoeKind = {
  says: "They let him down on a rope, and nobody pulled. Keep a post between you, or knock at his window.",
  tune: {
    ...PLAIN, ranged: true, heavy: true, tall: 2.2, radius: 0.5, weakRadius: 0.17, faces: 1, health: 180, speed: 1.4, rise: 1.5,
    near: 11, ring: 7.5, windup: SWING.lasts, lunge: FIST.lasts, lungeSpeed: 0, reach: FIST.reach, stops: 0, damage: FIST.damage, rest: DIVER.rests, flinch: 0.2, stagger: 1.1, kick: 0.6,
  },
  shapes,
  starts(_, foe, { health, waits, holds, rope }) {
    if (typeof health === "number") foe.health = health;
    foe.own = {
      does: "throw", hook: null, pitch: 0, gap: 8, line: 8, grabbed: false, cracked: false, down: null, hidden: 0, balks: 0, dived: false,
      rope: typeof rope === "number" ? Math.min(rope, THROW.rope) : THROW.rope, waits: typeof waits === "number" ? waits : null, holds: holds === true, dazzled: false,
    } satisfies Diver;
  },
  takes(_, foe: Foe<Diver>, { points, weak, by }) {
    foe.own.waits = null;
    if (by !== "shot") return points;
    if (!weak) return points * MIND.dull;
    const worth = isLit(foe) ? MIND.lit : isDark(foe) ? MIND.dark : 1;
    if (foe.mood === "lunge" && foe.own.does === "haul") foe.own.cracked = true;
    return points * worth;
  },
  danger({ mood, t, struck, own }: Foe<Diver>) {
    const air = Math.max(0, own.gap - THROW.from.ahead) / THROW.speed;
    if (mood === "windup") return own.does === "fist" ? FIST.raise + FIST.hits - t : SWING.lasts + THROW.leaves + air - t;
    if (mood !== "lunge" || own.does === "haul") return null;
    if (own.does === "fist") return struck ? null : FIST.hits - t;
    return own.hook ? Math.max(0, air - own.hook.far / THROW.speed) : THROW.leaves + air - t;
  },
  think(w, foe: Foe<Diver>, dt) {
    const { own } = foe;
    [foe.vx, foe.vz] = [0, 0];
    if (own.hook) own.hook.was = { x: own.hook.x, y: own.hook.y, z: own.hook.z };
    if (own.hook?.as === "home" && goesHome(w, foe, own.hook, dt)) own.hook = null;
    if (own.cracked) {
      [own.cracked, own.down] = [false, 0];
      moodOf(foe, "stagger");
      w.events.push({ kind: "freed" });
      say(w, "breaks", { x: foe.x, y: foe.y + 1.86, z: foe.z });
    } else if (own.down !== null && foe.mood === "stagger") {
      own.down += dt;
      if (own.down >= DIVER.broken) {
        own.down = null;
        moodOf(foe, "chase");
      }
    } else own.down = null;
    own.dazzled = foe.mood === "stagger" && (own.dazzled || foe.t < 0);
    switch (foe.mood) {
      case "rise":
        own.hook = null;
        if (foe.t >= diver.tune.rise) moodOf(foe, "chase");
        break;
      case "chase":
        comes(w, foe, dt);
        break;
      case "windup":
        if (own.does === "throw") {
          aims(w, foe, dt);
          if (foe.t < SWING.lasts) break;
        } else {
          if (foe.t < FIST.raise * 0.7) face(foe, headingTo(foe, w.hero), dt, 0.14);
          // Whom he has hauled in stays on the hook until he strikes, unless he dives.
          if (own.hook?.as === "holds") {
            if (w.hero.diving || w.hero.tangled <= 0) {
              w.events.push({ kind: "freed" });
              say(w, "slips", own.hook);
              comesHome(own.hook, 0.5, true);
            } else {
              bound(w, foe);
              w.hero.slowed = Math.min(w.hero.slowed, 0.15);
            }
          }
          if (foe.t < FIST.raise) break;
        }
        moodOf(foe, "lunge");
        tell(w, "lunge", foe);
        break;
      case "lunge":
        if (own.does === "throw") throws(w, foe, dt);
        else if (own.does === "haul") hauls(w, foe, dt);
        else {
          if (!foe.struck && foe.t >= FIST.hits) {
            foe.struck = true;
            strikes(w, foe);
          }
          if (foe.t >= FIST.lasts) rests(foe, "fist", DIVER.rests);
        }
        break;
      case "rest":
        if (own.does === "stuck" && own.hook?.as === "sticks" && (foe.t >= STUCK.tears || !sits(w, own.hook))) {
          foe.t = Math.max(foe.t, STUCK.tears);
          say(w, "tears", own.hook);
          comesHome(own.hook, STUCK.lasts - STUCK.tears + 0.12, false);
        }
        if (foe.t >= foe.rests) moodOf(foe, "chase");
        break;
      case "flinch":
        moodOf(foe, "chase");
        break;
      case "stagger":
        // A card has thrown him about: he holds nobody any more.
        if (own.hook && own.hook.as !== "home") comesHome(own.hook, REEL.home, true);
        if (own.down === null && foe.t >= diver.tune.stagger) moodOf(foe, "chase");
        break;
      case "held":
    }
  },
  doing({ mood, t, pace, own }: Foe<Diver>) {
    switch (mood) {
      case "held": case "flinch": return { act: "idle", t: null };
      case "chase": return { act: isMoving({ pace }) ? "walk" : "idle", t: null };
      case "windup": return own.does === "fist" ? { act: "raise", t } : { act: "windup", t };
      case "lunge": return { act: own.does, t };
      case "rest": return { act: own.does === "fist" ? "rest" : own.does, t };
      case "stagger": return own.down !== null ? { act: "broken", t: own.down } : own.dazzled ? { act: "dazzled", t: null } : { act: "stagger", t };
      default: return { act: mood, t };
    }
  },
};
