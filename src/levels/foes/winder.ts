import { deal } from "../blows";
import { face, gapTo, go, mayAttack, nearerThan, wayTo } from "../minds";
import {
  ahead, blow, chance, type Foe, type FoeKind, flatGap, headingTo, hurt, moodOf, passes, PLAIN, sees, smooth, tell, turnTo, type World,
} from "../world";
import { shapes } from "./winder-shapes";

/**
 * The Winder is driven by his spring. Fresh from winding he strikes three times: a thrust, a cut with the long hand, and a
 * cut back, each slower than the last by a third. Then it has run down: he stops, turns his back a little, and winds
 * himself up with his short hand. Whoever hits the key while his hand is at it lets the spring go: he runs wild, whirls
 * away like a top through whoever stands there, and lies dazed. Before that, as he stops and turns, it only costs him
 * double. What comes from the front costs him half: on his blade as long as he can fight, which does not stop him, and on
 * his thick case while he is run down.
 */

/** In metres, seconds, points and radians: his rules, his movements and his effects agree on these. */
export const WINDER = {
  /** How much longer each of the three takes than the first. */
  slower: [1, 4 / 3, 16 / 9],
  /** Of one attack at full spring: the warning, and the blow with what follows it. */
  windup: 0.6, blow: 0.34,
  /** The share of a warning after which he no longer turns. */
  aims: 0.7,
  thrust: { near: 3.1, hits: 0.1, speed: 11.5, reach: 1.95, wide: 0.24, damage: 12, push: 6 },
  /** The long hand sweeps from one bearing to the other, left being above 0, and hurts as it passes; at full spring. */
  cut: { near: 2.3, from: 0.035, to: 0.135, turns: [-1.75, 1.5], speed: 5, reach: 1.8, across: 1.4, damage: 11, push: 4 },
  back: { near: 2.3, from: 0.035, to: 0.135, turns: [1.8, -1.6], speed: 5, reach: 1.8, across: 1.4, damage: 13, push: 5 },
  /** Metres a second with a fresh spring, after one blow and after two; and as he goes round the banisher while others fight. */
  speed: [4.6, 3.45, 2.6], aside: 1.3,
  /** A set that has begun goes on: from how far he follows up, how fast he comes nearer as he draws, until when, and how near. */
  follows: { from: 1.7, speed: 2.9, until: 0.62, near: 1.5 },
  /** Seconds after which a spring that meets nobody goes on by itself: before the first blow, and between two. */
  idles: [6, 0.4],
  stop: 0.8, turn: 0.5, winds: 2, ready: 0.5,
  /** How far he turns away, to his right, and the half circle behind him in which he already has his back to somebody. */
  away: 1.95, behind: 1.5,
  /** His key is let go: he shakes, whirls, and falls on one knee. */
  wild: { warn: 0.55, lasts: 1.75, daze: 1.5, speed: 2.7, reach: 1.6, damage: 10, push: 5, others: 20 },
  parry: 0.28, front: 0.5,
  /** Seconds after a stagger for which there is no other, and after a flinch. */
  firm: 1.6, steady: 0.9,
} as const;
export const BLOWS = ["thrust", "cut", "back"] as const;
export type Phase = "stop" | "turn" | "wind" | "ready";
const LASTS: Readonly<Record<Phase, number>> = { stop: WINDER.stop, turn: WINDER.turn, wind: WINDER.winds, ready: WINDER.ready };

/** How far he has turned away at a moment of his turn, 0..1. */
export const turned = (t: number): number => smooth(0.05, WINDER.turn - 0.03, t);
/** Where the long hand points at a moment of a cut, at full spring. */
export function bladeAt({ from, to, turns: [a, b] }: { from: number; to: number; turns: readonly [number, number] }, t: number): number {
  const k = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return a + (b - a) * k * (0.6 + 0.4 * k);
}

/** How far his edge reaches at a bearing: least to his left, where his arm has to go across his own case. */
export const reachAt = ({ reach, across }: { reach: number; across: number }, bearing: number): number => reach - (reach - across) * smooth(0.45, 1.4, bearing);

export interface Winder {
  /** Blows since he was wound. */
  done: number;
  /** Seconds since his last blow, as he goes after somebody. */
  idles: number;
  phase: Phase;
  /** Where he looked as he began to turn. */
  from: number;
  /** Seconds of a parry, or null; and which of the two it is. */
  parry: number | null;
  high: boolean;
  wild: boolean;
  /** Where he whirls to, how the way bends, and whom he has mown down. */
  way: number;
  bends: number;
  mown: number[];
  firm: number;
  steady: number;
  /** What he was doing when a shot tried to stop him. */
  kept: { mood: Foe["mood"]; t: number; struck: boolean } | null;
}

const isUp = ({ mood, own }: Foe<Winder>): boolean => mood === "chase" || mood === "windup" || mood === "lunge" || mood === "flinch" || (mood === "rest" && own.phase === "ready");
/** Whether his spring has run down: he neither parries nor strikes until he has wound it. */
const isDown = ({ mood, own }: Foe<Winder>): boolean => mood === "rest" && own.phase !== "ready";
/** Whether his hand is at the key, which then can be let go. */
const isWinding = ({ mood, own }: Foe<Winder>): boolean => mood === "rest" && own.phase === "wind";
const slowOf = ({ own }: Foe<Winder>): number => WINDER.slower[Math.min(2, own.done)]!;

function begins(foe: Foe<Winder>, phase: Phase): void {
  moodOf(foe, "rest");
  foe.own.phase = phase;
  foe.own.from = foe.heading;
  foe.rests = LASTS[phase];
}
const says = (w: World, foe: Foe, what: string): void => void w.events.push({ kind: "own", what: `winder ${what}`, x: foe.x, y: foe.y + 1.4, z: foe.z });

/** Whether his point, or his edge as it passes, meets the banisher in this step. */
function meets(w: World, foe: Foe<Winder>, t: number, dt: number): boolean {
  const { hero } = w;
  if (Math.abs(hero.y - foe.y) > 1.4) return false;
  const kind = BLOWS[Math.min(2, foe.own.done)]!;
  const gap = flatGap(foe, hero);
  const off = turnTo(foe.heading, headingTo(foe, hero));
  if (kind === "thrust") {
    const { hits, reach, wide } = WINDER.thrust;
    if (t < hits - 0.03 || t > hits + 0.05) return false;
    return Math.cos(off) > 0 && Math.cos(off) * gap < reach + 0.2 && Math.abs(Math.sin(off)) * gap < wide + 0.28;
  }
  const own = WINDER[kind];
  if (gap > reachAt(own, off) + 0.22 || t + dt < own.from || t > own.to + dt) return false;
  const [was, is] = [bladeAt(own, t - dt), bladeAt(own, t)];
  const wide = 0.25 / Math.max(0.6, gap);
  return off > Math.min(was, is) - wide && off < Math.max(was, is) + wide;
}

function lunges(w: World, foe: Foe<Winder>, dt: number): void {
  const { own } = foe;
  const kind = BLOWS[Math.min(2, own.done)]!;
  const slow = slowOf(foe);
  const [t, each] = [foe.t / slow, dt / slow];
  const attack = WINDER[kind];
  const until = "hits" in attack ? attack.hits : attack.to;
  // Never into the banisher: his blade is long enough.
  if (t <= until && gapTo(w, foe) > 1.05) go(foe, foe.heading, 1, 0, attack.speed / slow);
  if (passes(t - each, each, until)) blow(w, foe, ahead(foe, attack.reach * 0.9, 0, 1.15));
  if (!foe.struck && meets(w, foe, t, each)) foe.struck = hurt(w, attack.damage, foe, attack.push);
  if (t < WINDER.blow) return;
  own.done++;
  own.idles = 0;
  if (own.done >= BLOWS.length) begins(foe, "stop");
  else moodOf(foe, "chase");
}

/** He whirls through whoever stands there, friend or foe. */
function whirls(w: World, foe: Foe<Winder>, dt: number): void {
  const { wild } = WINDER;
  const { own } = foe;
  if (foe.t < wild.warn || foe.t > wild.lasts) return;
  own.way += own.bends * dt;
  go(foe, own.way, 1, 0, wild.speed * (1 - 0.6 * smooth(wild.lasts - 0.5, wild.lasts, foe.t)));
  if (!foe.struck && gapTo(w, foe) < wild.reach && Math.abs(w.hero.y - foe.y) < 1.4) foe.struck = hurt(w, wild.damage, foe, wild.push);
  for (const other of [...w.foes]) {
    if (other === foe || own.mown.includes(other.id) || other.mood === "rise" || flatGap(foe, other) > wild.reach || Math.abs(other.y - foe.y) > 1.4) continue;
    own.mown.push(other.id);
    const way = headingTo(foe, other);
    deal(w, other, "trap", { points: wild.others, way: [Math.sin(way), 0, Math.cos(way)], push: 1 });
  }
}

export const winder: FoeKind = {
  says: "Its blades slow with every swing — shoot the key in its back while it winds up.",
  tune: {
    // The blueprint's 90 health were gone, one against one, before he ever wound himself; and that is what he is about.
    ...PLAIN, radius: 0.36, weakRadius: 0.44, faces: -1, health: 140, speed: WINDER.speed[0], tall: 2.1, rise: 1.7,
    near: WINDER.thrust.near, ring: 3.7, windup: WINDER.windup, lunge: WINDER.blow, lungeSpeed: WINDER.thrust.speed, reach: WINDER.thrust.reach, damage: WINDER.thrust.damage, rest: WINDER.stop,
    flinch: 0.24, stagger: 0.9, kick: 1.4, stops: 0,
  },
  shapes,
  starts: (_, foe) => void (foe.own = { done: 0, idles: 0, phase: "ready", from: 0, parry: null, high: false, wild: false, way: 0, bends: 0, mown: [], firm: 0, steady: 0, kept: null } satisfies Winder),
  danger(foe: Foe<Winder>) {
    const { mood, t, own } = foe;
    const slow = slowOf(foe);
    const kind = BLOWS[Math.min(2, own.done)]!;
    const hits = (kind === "thrust" ? WINDER.thrust.hits : (WINDER[kind].from + WINDER[kind].to) / 2) * slow;
    if (mood === "windup") return WINDER.windup * slow + hits - t;
    if (mood === "lunge") return t < hits ? hits - t : null;
    return mood === "stagger" && own.wild && t < WINDER.wild.warn ? WINDER.wild.warn - t : null;
  },
  takes(w, foe: Foe<Winder>, { weak, points }, way) {
    const { own } = foe;
    const front = way[0] * Math.sin(foe.heading) + way[2] * Math.cos(foe.heading) < -0.3;
    const [parried, rings] = [front && !weak && isUp(foe), front && !weak && isDown(foe)];
    const counts = parried || rings ? points * WINDER.front : points;
    if (rings) says(w, foe, "rings");
    if (counts * (foe.guard ?? 1) >= foe.health) return counts;
    const keeps = (): void => void (own.kept ??= { mood: foe.mood, t: foe.t, struck: foe.struck });
    if (parried) {
      // He goes on through it: that is what a blade is for.
      keeps();
      if (foe.mood === "chase" && (own.parry === null || own.parry > 0.14)) [own.parry, own.high] = [0, !own.high];
      says(w, foe, "parries");
    } else if (weak && isWinding(foe)) {
      own.wild = true;
      own.mown = [];
      // Away from the banisher, more or less, and never straight.
      own.bends = (chance(w) - 0.5) * 2.4;
      own.way = headingTo(w.hero, foe) + (chance(w) - 0.5) * 1.2;
      says(w, foe, "wild");
    } else if (foe.mood === "stagger" || isDown(foe) || own.firm > 0 || (!weak && own.steady > 0)) keeps();
    return counts;
  },
  think(w, foe: Foe<Winder>, dt) {
    const { own } = foe;
    const { hero } = w;
    const { tune } = winder;
    const gap = gapTo(w, foe);
    const to = headingTo(foe, hero);
    [foe.vx, foe.vz] = [0, 0];
    if (own.kept) Object.assign(foe, own.kept);
    own.kept = null;
    [own.firm, own.steady] = [Math.max(0, own.firm - dt), Math.max(0, own.steady - dt)];
    if (own.parry !== null && ((own.parry += dt) >= WINDER.parry || foe.mood !== "chase")) own.parry = null;
    switch (foe.mood) {
      case "rise":
        Object.assign(own, { done: 0, idles: 0, wild: false });
        if (foe.t >= tune.rise) moodOf(foe, "chase");
        break;
      case "chase": {
        // Whatever threw him out of his rest, he still has to wind himself.
        if (own.done >= BLOWS.length) {
          begins(foe, "stop");
          break;
        }
        own.idles += dt;
        if (!own.done && own.idles > WINDER.idles[0]) [own.done, own.idles] = [1, 0];
        const way = wayTo(w, foe);
        face(foe, way, dt, own.done ? 0.12 : 0.18);
        const { near } = WINDER[BLOWS[own.done]!];
        const free = mayAttack(w, foe);
        const meetsHim = free && gap < near + (own.done ? WINDER.follows.from : 0) && Math.abs(hero.y - foe.y) < 1.2 && Math.abs(turnTo(foe.heading, to)) < 0.6 && sees(w, foe, hero);
        // The spring does not wait: the second blow and the third fall, if need be, through the air.
        if ((meetsHim && foe.t > (own.done ? 0.08 : 0.3)) || (own.done && own.idles > WINDER.idles[1])) {
          moodOf(foe, "windup");
          tell(w, "windup", foe);
          break;
        }
        const speed = WINDER.speed[own.done]!;
        if ((free && nearerThan(w, foe) < 2) || foe.lost > 0 || Math.abs(turnTo(way, to)) > 0.3) {
          if (gap > 1.5) go(foe, way, 1, 0, speed);
          break;
        }
        // Others are at him: he waits his turn, point first, and goes round.
        const off = gap - tune.ring;
        if (Math.abs(off) > 0.8) go(foe, to, Math.sign(off), 0, speed * 0.7);
        else go(foe, to, 0, foe.side, WINDER.aside);
        if (foe.t > 0.5 && Math.abs(foe.pace.left) < 0.15 && Math.abs(off) <= 0.8 && chance(w) < 0.05) foe.side = foe.side === 1 ? -1 : 1;
        break;
      }
      case "windup": {
        const lasts = WINDER.windup * slowOf(foe);
        if (foe.t < lasts * WINDER.aims) face(foe, to, dt, 0.2);
        const { follows } = WINDER;
        const late = foe.t / lasts;
        if (own.done && gap > follows.near) go(foe, to, 1, 0, (follows.speed / slowOf(foe)) * smooth(0, 0.14, late) * (1 - smooth(follows.until - 0.14, follows.until, late)));
        if (foe.t < lasts) break;
        moodOf(foe, "lunge");
        tell(w, "lunge", foe);
        break;
      }
      case "lunge":
        lunges(w, foe, dt);
        break;
      case "rest":
        if (own.phase === "turn") foe.heading = own.from - WINDER.away * turned(foe.t);
        if (own.phase === "ready" && foe.t > 0.08 && foe.t < 0.4) face(foe, to, dt, 0.3);
        if (foe.t < foe.rests) break;
        if (own.phase === "stop") begins(foe, Math.abs(turnTo(foe.heading, to)) > WINDER.behind ? "wind" : "turn");
        else if (own.phase === "turn") begins(foe, "wind");
        else if (own.phase === "wind") {
          Object.assign(own, { done: 0, idles: 0 });
          begins(foe, "ready");
          says(w, foe, "wound");
        } else moodOf(foe, "chase");
        break;
      case "flinch":
        own.steady = WINDER.steady;
        if (foe.t >= tune.flinch) moodOf(foe, "chase");
        break;
      case "stagger":
        if (own.wild) {
          whirls(w, foe, dt);
          if (foe.t < WINDER.wild.lasts + WINDER.wild.daze) break;
          // What was left of the spring is enough for two more blows.
          Object.assign(own, { wild: false, done: 1, idles: 0 });
        } else if (foe.t < tune.stagger) break;
        own.firm = WINDER.firm;
        moodOf(foe, "chase");
        break;
      case "held":
    }
  },
  doing(foe: Foe<Winder>) {
    const { mood, t, pace, own } = foe;
    const kind = BLOWS[Math.min(2, own.done)]!;
    switch (mood) {
      case "held": return { act: "idle", t: null };
      case "chase": {
        if (own.parry !== null) return { act: own.high ? "parry high" : "parry", t: own.parry };
        const [forth, aside] = [Math.abs(pace.ahead), Math.abs(pace.left)];
        if (Math.max(forth, aside) < 0.25) return { act: own.done ? "tired" : "idle", t: null };
        return { act: aside > forth ? "sidewalk" : own.done ? "trudge" : "walk", t: null };
      }
      case "windup": return { act: { thrust: "windup", cut: "draw", back: "coil" }[kind], t };
      case "lunge": return { act: kind, t };
      case "rest": return { act: own.phase, t };
      case "stagger":
        if (!own.wild) return { act: "stagger", t };
        return t < WINDER.wild.lasts ? { act: "wild", t } : { act: "daze", t: t - WINDER.wild.lasts };
      default: return { act: mood, t };
    }
  },
};
