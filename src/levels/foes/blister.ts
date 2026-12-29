import { castRay, footing } from "../ground";
import { face, gapTo, go, isMoving, mayAttack, wayTo } from "../minds";
import {
  ahead, blow, chance, clamp, type Foe, type FoeKind, flatGap, headingTo, hurt, leadOn, lob, moodOf, near, passes, PLAIN, sees, smooth, type Spot, tell, throwBolt, turnTo, type Volume, type World,
} from "../world";
import { shapes } from "./blister-shapes";

/**
 * The Blister winds along the floor like a train of five blister packs with a medicine bottle for an engine, and never
 * goes sideways. From afar it rears and spits three pills, which burst where they lie; then it runs at him, puts its chin
 * on the floor and brings the needle of its tail over its own head. The amber in its bottle is dull while it winds along,
 * and the thick glass holds half of a shot; it shines, and takes all of it, from the moment it opens up to attack until it
 * has rested. Every shot at its body bursts a pack off it: it gets shorter and faster, and when two are gone it runs away.
 */
export const BLISTER = {
  packs: 5, least: 3,
  /** Metres from hinge to hinge, and how high the middle of its packs is as modelled. */
  link: 0.28, high: 0.56,
  /** Metres a second more for every pack it has lost, and how fast and far it runs away when it has only the least. */
  quicker: 0.65, flees: { metres: 4, fast: 6, most: 1.5 },
  spit: { warns: 0.95, lasts: 0.66, pops: [0.09, 0.28, 0.47], flies: 0.8, weight: 14, damage: 5, from: 3, to: 8, rests: 0.9 },
  /** A pill lies there for `warn` seconds and bursts. */
  pill: { r: 1.15, warn: 1, lasts: 0.12, damage: 10, aside: 1.75 },
  sting: { warns: 0.76, lasts: 0.4, hits: 0.14, near: 2.4, nearing: 3.5, dash: 6, wide: 0.5, damage: 12, stuck: 1.5, pulls: 0.9 },
  /** Seconds before it may spit: the first time, and after an attack. Shots do not make it wait longer. */
  waits: { first: 0.35, then: 1.1 },
  /** Metres from him at which it stops, and so many before that it slows down: any nearer, and its needle would go over him. */
  keeps: { gap: 1.05, slows: 0.35, back: 1.5, until: 0.45 },
  /** From when on its bottle is open in each warning, and the share of a shot that the glass lets through before. */
  opens: { spit: 0.46, sting: 0.4, holds: 0.3 },
  /** What the needle leaves in him: a share of his speed, for so many seconds. */
  poison: { share: 0.6, seconds: 2 },
  /** How often it spits before it runs at him: the first time, and from then on. How fast it runs, how far from him it slows to a crawl, and for how many seconds it slides on when it stops to sting. */
  spits: [1, 2], runs: { fast: 8.4, until: 3.1, skids: 0.24 },
  /** Seconds for which it goes on towards him when it no longer sees him, instead of along the level's way. */
  recalls: 4,
  /** Radians by which it winds, and how many of them for every metre. */
  winds: 0.5, windings: 2.3,
  /** Seconds in which its tail closes up after a pack is gone. */
  closes: 0.24,
} as const;

// ---------- Its spine ----------

/**
 * Seconds, then: how high its first pack is and how far ahead of its place; how far its front rears up; how far the first
 * pack nods, and the head on it; the pitch of the second pack, how much more the last one has, and the tail beyond that;
 * how far the rod of the tail is out, and how straight its needle is. Its model hangs on the same numbers.
 */
type Key = readonly [t: number, up: number, forth: number, rear: number, nod: number, neck: number, rises: number, bows: number, tail: number, rod: number, straight: number];
const STANDS: Key = [0, 0.56, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const CRAWLS: Key = [0, 0.34, 0, 0, 0, 0.04, 0, 0.3, 0.3, 0, 0];
export const SPINES: Readonly<Record<string, readonly Key[]>> = {
  idle: [STANDS],
  crawl: [CRAWLS],
  run: [[0, 0.26, 0, 0, 0, 0.02, 0, 0, -0.1, 0, 0.35]],
  rise: [[0, 0.17, -1, 0, 0, 0.02, 0, 0, -0.15, 0, 0.6], [0.8, 0.19, -0.02, 0, 0, 0, 0, 0, -0.1, 0, 0.4], [0.95, 0.24, 0.05, 0, 0.05, 0.12, 0, 0.1, 0, 0, 0.1], [1.12, 0.62, 0, 0, 0, -0.12, 0, 0.15, 0.3, 0, -0.1], [1.25, ...rest(CRAWLS)]],
  windup: [
    // It pulls back and puts its chin down, shoots up like a cobra, sways, and draws back once more just before it spits.
    [0, ...rest(CRAWLS)], [0.25, 0.25, -0.17, 0, 0.1, 0.32, 0, 0.12, 0.55, 0, -0.2], [0.31, 0.24, -0.18, 0, 0.1, 0.34, 0, 0.12, 0.6, 0, -0.2], [0.46, 0.54, 0.03, 1.32, 0, 0.74, 0, 0.3, 0.6, 0, 0],
    [0.57, 0.48, -0.08, 1.08, 0, 0.5, 0, 0.22, 0.42, 0, 0], [0.82, 0.51, -0.12, 1.16, 0, 0.6, 0, 0.3, 0.6, 0, -0.1], [0.95, 0.45, -0.25, 1.3, 0, 0.76, 0, 0.4, 0.85, 0, -0.2],
  ],
  spit: [
    [0, 0.45, -0.25, 1.3, 0, 0.76, 0, 0.4, 0.85, 0, -0.2], [0.09, 0.45, 0.16, 0.52, 0, 0.22, 0, 0, 0.1, 0, 0.3], [0.2, 0.48, -0.1, 1.06, 0, 0.56, 0, 0.3, 0.6, 0, 0],
    [0.28, 0.45, 0.16, 0.52, 0, 0.22, 0, 0, 0.1, 0, 0.3], [0.39, 0.48, -0.12, 1.1, 0, 0.58, 0, 0.32, 0.65, 0, 0],
    [0.47, 0.42, 0.18, 0.42, 0, 0.2, 0, 0.03, 0.05, 0, 0.35], [0.56, 0.46, 0.0, 0.78, 0, 0.2, 0, 0.24, 0.42, 0, 0], [0.66, 0.42, 0, 0.62, 0, 0.12, 0, 0.2, 0.35, 0, 0],
  ],
  rest: [[0, 0.42, 0, 0.62, 0, 0.12, 0, 0.2, 0.35, 0, 0], [0.22, 0.27, 0.05, 0, 0.05, 0.36, 0, 0.05, 0, 0, 0.15], [0.32, 0.31, 0.03, 0, 0, 0.28, 0, 0.12, 0.1, 0, 0.1], [0.68, 0.3, 0.02, 0, 0, 0.3, 0, 0.1, 0.05, 0, 0.1], [0.9, ...rest(CRAWLS)]],
  arch: [
    [0, ...rest(CRAWLS)], [0.17, 0.47, 0.06, 0, -0.05, -0.18, -0.12, -0.1, -0.3, 0, 0], [0.44, 0.24, -0.1, 0, 0.1, 0, 1.62, 1.2, 0.35, 0, 0.45], [0.52, 0.21, -0.08, 0, 0.06, 0.04, 1.42, 1.02, 0.2, 0, 0.6],
    [0.76, 0.2, -0.14, 0, 0.06, 0.04, 1.34, 0.92, 0.05, 0, 0.75],
  ],
  sting: [[0, 0.2, -0.14, 0, 0.06, 0.04, 1.34, 0.92, 0.05, 0, 0.75], [0.14, 0.2, 0.15, 0, 0.02, 0.02, 1.68, 1.92, 0.58, 1, 1], [0.21, 0.18, 0.18, 0, 0.02, 0.06, 1.72, 1.96, 0.52, 0.94, 1.1], [0.4, 0.2, 0.18, 0, 0.02, 0.02, 1.68, 1.92, 0.58, 1, 1]],
  stuck: [
    [0, 0.2, 0.18, 0, 0.02, 0.02, 1.68, 1.92, 0.58, 1, 1], [0.24, 0.26, 0.02, 0, 0.1, -0.06, 1.56, 1.98, 0.66, 1, 1], [0.32, 0.2, 0.17, 0, 0.02, 0.04, 1.68, 1.92, 0.58, 1, 1],
    [0.58, 0.28, 0.0, 0, 0.12, -0.08, 1.54, 1.98, 0.68, 1, 1], [0.66, 0.2, 0.17, 0, 0.02, 0.05, 1.68, 1.92, 0.58, 1, 1], [0.96, 0.3, -0.04, 0, 0.14, -0.1, 1.5, 2, 0.7, 1, 1],
    [1.06, 0.3, -0.1, 0, 0.05, -0.12, 1.05, 0.8, 0.1, 0.5, 0.8], [1.24, 0.42, -0.06, 0, 0, 0, -0.1, -0.05, -0.1, 0.1, 0.3], [1.36, 0.36, 0, 0, 0, 0.1, 0.05, 0.4, 0.4, 0, -0.1], [1.5, ...rest(CRAWLS)],
  ],
  pulls: [[0, 0.2, 0.18, 0, 0.02, 0.02, 1.68, 1.92, 0.58, 1, 1], [0.16, 0.24, 0, 0, 0.05, 0, 1.5, 1.3, 0.3, 0.5, 0.8], [0.44, 0.34, -0.06, 0, 0, -0.1, 0.75, 0.7, 0.3, 0, 0.2], [0.66, 0.38, 0, 0, 0, 0.1, 0, 0.1, 0, 0, 0], [0.9, ...rest(CRAWLS)]],
  flinch: [[0, ...rest(CRAWLS)], [0.07, 0.3, 0.08, 0, 0.12, 0.2, 0.22, 0.75, 0.5, 0, 0.1], [0.18, 0.46, -0.03, 0, -0.06, -0.2, -0.06, 0.1, 0.2, 0, 0], [0.3, ...rest(CRAWLS)]],
  stagger: [
    [0, ...rest(CRAWLS)], [0.08, 0.47, -0.16, 0.95, 0, -0.35, 0, 0.6, 0.8, 0, 0.3], [0.21, 0.165, 0.05, 0, 0, 0.06, 0, 0, -0.1, 0, 0.6], [0.28, 0.24, 0.04, 0.06, 0, 0, 0, 0.12, 0.1, 0, 0.5], [0.35, 0.165, 0.03, 0, 0, 0.05, 0, 0, -0.1, 0, 0.6],
    [0.5, 0.175, 0.02, 0, 0, 0.02, 0, 0.02, -0.05, 0, 0.5], [0.7, ...rest(CRAWLS)],
  ],
  death: [
    [0, ...rest(CRAWLS)], [0.12, 0.44, -0.1, 0.5, 0, -0.55, 0.4, 1.3, 0.8, 0.3, 0.6], [0.34, 0.3, 0, 0, 0.05, -0.1, 0.3, 0.2, 0.3, 0.2, 0.8], [0.6, 0.15, 0, 0, 0, 0.1, 0, 0, 0, 0, 0.6], [1.5, 0.165, 0, 0, 0, 0.05, 0, 0.02, 0, 0, 0.8],
  ],
};
type Values = readonly [number, number, number, number, number, number, number, number, number, number];
function rest([, ...values]: Key): Values {
  return values as unknown as Values;
}
export interface Spine {
  up: number; forth: number; rear: number; nod: number; neck: number; rises: number; bows: number; tail: number; rod: number; straight: number;
}
export function spineOf(act: string, t: number | null): Spine {
  const keys = SPINES[act] ?? SPINES.idle!;
  const now = t ?? 0;
  const next = keys.findIndex(([at]) => at > now);
  const [a, b] = next < 0 ? [keys.at(-1)!, keys.at(-1)!] : next === 0 ? [keys[0]!, keys[0]!] : [keys[next - 1]!, keys[next]!];
  // A blow gets faster and faster; everything else begins and ends softly.
  const strikes = (act === "sting" && next === 1) || (act === "spit" && next > 0 && next % 2 === 1 && next < 6);
  const k = a === b ? 0 : strikes ? ((now - a[0]) / (b[0] - a[0])) ** 1.7 : smooth(a[0], b[0], now);
  const [up, forth, rear, nod, neck, rises, bows, tail, rod, straight] = rest(a).map((v, i) => v + (rest(b)[i]! - v) * k) as unknown as Values;
  return { up, forth, rear, nod, neck, rises, bows, tail, rod, straight };
}

/** Left, up and ahead, in its own metres. */
type Own3 = readonly [left: number, up: number, forth: number];
/** A piece of its spine: its front joint, and which way it lies: radians to its left, and with its nose down. */
export interface Piece {
  at: Own3;
  yaw: number;
  pitch: number;
}
export interface Body {
  /** The packs that are still there, the first one first; `at` is the middle of that, and the front hinge of all others. */
  packs: Piece[];
  head: Piece;
  tail: Piece;
  /** The point of its needle. */
  tip: Own3;
}
/** What bends it besides its act: how many packs it has, how each of them lies behind the first, where its head looks. */
export interface Bends {
  packs: number;
  yaws: readonly number[];
  gaze: number;
  /** The side on which its tail passes its head, and how far that is still open where a pack was, 1 to 0. */
  side: 1 | -1;
  gap: number;
}
export const HALF = BLISTER.link / 2;
/** Metres of its tail: to the end of the hub, the needle beyond it, and the rod when it is out. */
export const TAIL = { hub: 0.067, needle: 0.227, rod: 0.42 } as const;
/** So much along a piece, backwards. */
export const along = ({ at: [x, y, z], yaw, pitch }: Piece, far: number): Own3 => [x - Math.sin(yaw) * Math.cos(pitch) * far, y + Math.sin(pitch) * far, z - Math.cos(yaw) * Math.cos(pitch) * far];

export function bodyOf({ up, forth, rear, nod, neck, rises, bows, tail, rod }: Spine, { packs, yaws, gaze, side, gap }: Bends): Body {
  const { link } = BLISTER;
  // Its front rears over the third pack, which stays where it is.
  const lift = link * Math.sin(rear * 0.4) + HALF * Math.sin(rear);
  const back = link + HALF - link * Math.cos(rear * 0.4) - HALF * Math.cos(rear);
  const first: Piece = { at: [0, up + lift, forth - back], yaw: 0, pitch: nod - rear };
  const arch = clamp(rises / 1.68, 0, 1);
  const lost = BLISTER.packs - packs;
  const list = [first];
  let at = along(first, HALF);
  for (let i = 1; i < packs; i++) {
    // The arch of a short one is flatter, and passes beside its head instead of over it.
    const share = (i - 1) / (packs - 2);
    const one: Piece = {
      at, yaw: (yaws[i - 1] ?? 0) * (1 - arch * 0.85) + arch * side * lost * 0.2,
      pitch: (i === 1 ? -0.4 * rear : 0) + rises + bows * (1 - 0.2 * lost * arch) * share,
    };
    list.push(one);
    at = along(one, link);
  }
  const last = list.at(-1)!;
  const end: Piece = { at: along(last, link * (1 + gap)), yaw: last.yaw, pitch: last.pitch + tail + arch * lost * 0.24 };
  return {
    packs: list, tail: end, tip: along(end, TAIL.hub + TAIL.rod * rod + TAIL.needle),
    head: { at: along(first, -HALF), yaw: gaze, pitch: first.pitch + neck },
  };
}
/** The middle of its bottle, and its mouth, as metres before its neck. */
const [BOTTLE, MOUTH] = [0.17, 0.42];

// ---------- What it keeps in mind ----------

/** A foot in the world. While it is in the air, `from` is where it left, and `goes` how far it is, 0 to 1. */
export interface Foot {
  x: number;
  z: number;
  up: number;
  from: { x: number; z: number };
  goes: number | null;
}
export interface BlisterOwn {
  packs: number;
  /** The hinge behind each pack but the first, on the floor: they follow one another round every bend. */
  knots: { x: number; z: number }[];
  yaws: number[];
  gaze: number;
  /** 1 as a pack bursts, 0 when its tail has closed up. */
  gap: number;
  /** Left and right foot of each pack. */
  feet: Foot[];
  gait: number;
  /** Which attack this is, how often it has spat, how many attacks it has made, and whether its needle got him. */
  stings: boolean;
  spits: number;
  attacks: number;
  got: boolean;
  /** Seconds until it may spit, whether it runs at him, and whether nothing throws it over until it has made an attack. */
  waits: number;
  runs: boolean;
  /** Seconds for which it has not seen him. */
  blind: number;
  /** Metres a second with which it came into its attack. */
  slides: number;
  stubborn: boolean;
  /** What it was doing as a shot met it that cannot stop it. */
  goesOn: { mood: Foe["mood"]; t: number } | null;
  /** Metres it still runs away, and seconds it has done so. */
  flees: number;
  fled: number;
  /** Seconds for which he is slow. */
  poison: number;
}
type Blister = Foe<BlisterOwn>;

/** Half as wide as it stands, and how far each pair reaches ahead. */
export const STANCE = { idle: 0.475, crawl: 0.56, braced: 0.62, run: 0.68 } as const;
export const REACHES = [0.11, 0.05, 0, -0.05, -0.1] as const;
const bendsOf = ({ own, side }: Blister): Bends => ({ packs: own.packs, yaws: own.yaws, gaze: own.gaze, side, gap: own.gap });
/** Its body right now. */
export function bodyNow(foe: Blister, w: World): Body {
  const { act, t } = blister.doing(foe, w);
  return bodyOf(spineOf(act, t), bendsOf(foe));
}
const inWorld = (foe: Foe, [left, up, forth]: Own3): Spot => ahead(foe, forth, left, up);

function lieStraight(foe: Blister): void {
  const { own } = foe;
  own.knots = [1, 2, 3, 4].map((i) => {
    const { x, z } = ahead(foe, -HALF - BLISTER.link * i);
    return { x, z };
  });
  own.yaws = [0, 0, 0, 0];
  own.feet = Array.from({ length: 10 }, (_, i) => {
    const at = homeOf(foe, i);
    return { ...at, up: 0, from: at, goes: null };
  });
}
/** Where a foot belongs. */
function homeOf(foe: Blister, i: number, wide: number = STANCE.crawl): { x: number; z: number } {
  const { yaws } = foe.own;
  const pack = Math.floor(i / 2);
  const left = i % 2 ? -1 : 1;
  let [x, z] = [0, 0];
  if (pack > 0) {
    z = -HALF;
    for (let j = 1; j <= pack; j++) {
      const far = j === pack ? HALF : BLISTER.link;
      [x, z] = [x - Math.sin(yaws[j - 1]!) * far, z - Math.cos(yaws[j - 1]!) * far];
    }
  }
  const yaw = pack ? yaws[pack - 1]! : 0;
  const at = ahead(foe, z + Math.cos(yaw) * REACHES[pack]! - Math.sin(yaw) * left * wide, x + Math.sin(yaw) * REACHES[pack]! + Math.cos(yaw) * left * wide);
  return { x: at.x, z: at.z };
}
/** Every pack goes where the one before it went, and bends no further than its hinge. */
function follow(foe: Blister, dt: number, straight: number): void {
  const { own } = foe;
  let before = ahead(foe, -HALF) as { x: number; z: number };
  if (flatGap(before, own.knots[0]!) > 1) return lieStraight(foe);
  let way = foe.heading;
  own.knots.forEach((knot, i) => {
    way += clamp(turnTo(way, headingTo(knot, before)), -0.52, 0.52) * 0.5 ** (straight * dt * 12);
    [knot.x, knot.z] = [before.x - Math.sin(way) * BLISTER.link, before.z - Math.cos(way) * BLISTER.link];
    own.yaws[i] = turnTo(foe.heading, way);
    before = knot;
  });
}
/** Its feet stand still on the floor, and go in a wave from the last pair to the first. */
function walkOn(foe: Blister, dt: number): void {
  const { own, pace } = foe;
  const fast = Math.hypot(pace.ahead, pace.left);
  const stride = Math.min(0.95, 0.42 + 0.1 * fast);
  own.gait += (fast * dt) / stride;
  const way = { x: Math.sin(foe.heading) * pace.ahead + Math.cos(foe.heading) * pace.left, z: Math.cos(foe.heading) * pace.ahead - Math.sin(foe.heading) * pace.left };
  const flying = own.feet.filter(({ goes }) => goes !== null).length;
  let steps = flying;
  // It only stands tall while it waits; whatever it attacks with it does from down low, with its needles further out.
  const still = foe.mood === "chase" || foe.mood === "held" ? STANCE.idle : STANCE.braced;
  own.feet.forEach((foot, i) => {
    const pack = Math.floor(i / 2);
    const home = homeOf(foe, i, fast <= 0.3 ? still : own.flees > 0 || own.runs ? STANCE.run : STANCE.crawl);
    const share = own.gait + pack * 0.22 + (i % 2) * 0.5;
    const phase = share - Math.floor(share);
    const off = flatGap(foot, home);
    if (off > 0.7) Object.assign(foot, home, { goes: null, up: 0 });
    const lands = fast > 0.3 ? 0.4 / (fast / stride) : 0.17;
    if (foot.goes === null) {
      const due = fast > 0.3 ? phase >= 0.6 && phase < 0.8 && off > 0.02 : off > 0.09 && steps < 3;
      // Its thighs are short: a foot can be too near as well as too far.
      const hip = flatGap(foot, homeOf(foe, i, 0.14));
      if (!due && off < 0.36 && hip > 0.33 && hip < 0.72) return;
      Object.assign(foot, { goes: 0, from: { x: foot.x, z: foot.z } });
      steps++;
    }
    const goes = Math.min(1, foot.goes! + dt / Math.max(0.05, lands));
    // It comes down as far before its place as it will be behind it when it leaves the floor again.
    const lead = fast > 0.3 ? (0.6 * stride) / fast / 2 : 0;
    const k = smooth(0, 1, goes);
    foot.x = foot.from.x + (home.x + way.x * lead - foot.from.x) * k;
    foot.z = foot.from.z + (home.z + way.z * lead - foot.from.z) * k;
    foot.up = Math.sin(goes * Math.PI) * (fast > 0.3 ? 0.1 : 0.06);
    foot.goes = goes < 1 ? goes : null;
    if (foot.goes === null) foot.up = 0;
  });
}

// ---------- How it fights ----------

/** Whether the amber in its bottle lies open and shines. */
export function isOpen({ mood, t, own }: Foe<BlisterOwn>): boolean {
  if (mood === "windup") return t > (own.stings ? BLISTER.opens.sting : BLISTER.opens.spit);
  return mood === "lunge" || mood === "rest" || mood === "stagger";
}
const speedOf = ({ own }: Blister): number => blister.tune.speed + (BLISTER.packs - own.packs) * BLISTER.quicker;
function isFree(w: World, foe: Foe, heading: number, far = 1.3): boolean {
  const way = [Math.sin(heading), 0, Math.cos(heading)] as const;
  const there = footing(w, { x: foe.x + way[0] * far, y: foe.y, z: foe.z + way[2] * far });
  return there !== null && Math.abs(there.y - foe.y) < 0.6 && castRay(w, [foe.x, foe.y + 0.35, foe.z], way, far + 0.4, { solid: true, floors: false }).what === null;
}
/** Goes the way it looks, and turns while it goes. */
function windOn(foe: Blister, way: number, dt: number, fast: number, share = 0.1): void {
  const off = Math.abs(turnTo(foe.heading, way));
  face(foe, way, dt, share);
  go(foe, foe.heading, 1 - 0.55 * Math.min(1, off / 1.8), 0, fast);
}
function comeOn(w: World, foe: Blister, dt: number): void {
  const { own } = foe;
  const { hero } = w;
  const gap = gapTo(w, foe);
  const to = headingTo(foe, hero);
  const fast = speedOf(foe);
  own.runs &&= own.flees <= 0;
  if (own.flees > 0) {
    // Slantwise, so that he sees how short it has become.
    const away = to + Math.PI;
    const way = [1, 1.4, 0.5, 0, -0.5, -1, -1.5].map((turn) => away + turn * foe.side).find((one) => isFree(w, foe, one, 1.7)) ?? away;
    own.fled += dt;
    windOn(foe, way + Math.sin(foe.way * 4) * 0.25, dt, BLISTER.flees.fast, 0.2);
    own.flees -= Math.max(0, foe.pace.ahead) * dt;
    if (own.flees > 0 && own.fled < BLISTER.flees.most) return;
    // Then it wheels round and comes for him, unless he has not seen it spit yet.
    [own.flees, own.spits] = [0, own.attacks ? BLISTER.spits[1] : 0];
    return;
  }
  const comes = own.spits >= BLISTER.spits[own.attacks > 1 ? 1 : 0]!;
  const winding = Math.sin(foe.way * BLISTER.windings + foe.id * 2.1) * BLISTER.winds;
  const seen = sees(w, foe, hero, 0.5);
  own.blind = seen ? 0 : own.blind + dt;
  own.runs = seen && comes && gap > BLISTER.runs.until + (own.runs ? 0 : 1);
  if (!seen || comes || gap < BLISTER.spit.from + 0.4) {
    const { keeps } = BLISTER;
    const slows = seen ? clamp((gap - keeps.gap) / keeps.slows, 0, 1) : 1;
    // For a while it still knows where he went, and feels its way round whatever he stands behind.
    const round = seen || own.blind > BLISTER.recalls ? undefined : [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6].map((turn) => to + turn * foe.side).find((one) => isFree(w, foe, one));
    windOn(foe, (round ?? wayTo(w, foe)) + winding * clamp((gap - 1.5) / 3, 0, 1), dt, (own.runs ? Math.max(BLISTER.runs.fast, fast) : fast * (comes ? 1.15 : 1)) * slows, 0.12);
    return;
  }
  foe.lost = 0;
  // Round him, always forwards.
  const inward = clamp((gap - blister.tune.ring) * 0.5, -0.9, 1.25);
  const round = (side: number): number => to + side * (Math.PI / 2 - inward);
  if (!isFree(w, foe, round(foe.side)) && isFree(w, foe, round(-foe.side))) foe.side = -foe.side as 1 | -1;
  windOn(foe, round(foe.side) + winding, dt, fast);
}

/** Whether its needle reaches him now: it hurts where its point comes down, and not whoever stands under its body. */
function isStung(w: World, foe: Blister): boolean {
  const { hero } = w;
  const [, , forth] = bodyNow(foe, w).tip;
  const [dx, dz] = [hero.x - foe.x, hero.z - foe.z];
  const [on, aside] = [dx * Math.sin(foe.heading) + dz * Math.cos(foe.heading), dx * Math.cos(foe.heading) - dz * Math.sin(foe.heading)];
  return on > forth - 0.45 && on < forth + 0.42 && Math.abs(aside) < BLISTER.sting.wide && Math.abs(hero.y - foe.y) < 1;
}
/** Its point after the strike, ahead of its place. */
const reachOf = (foe: Blister): number => bodyOf(spineOf("sting", BLISTER.sting.hits), bendsOf(foe)).tip[2];

function spit(w: World, foe: Blister, which: number): void {
  const { spit: own, pill } = BLISTER;
  const { hero } = w;
  const from = inWorld(foe, along(bodyNow(foe, w).head, -MOUTH));
  const lead = leadOn(w, own.flies, 0.55);
  const across = headingTo(foe, hero) + Math.PI / 2;
  // The first where he will be, and one to each side: he has to go forward or back.
  const aside = which === 0 ? 0 : (which === 1 ? 1 : -1) * foe.side * pill.aside * (0.9 + 0.2 * chance(w));
  const to = { x: lead.x + Math.sin(across) * aside, y: hero.y + 0.05, z: lead.z + Math.cos(across) * aside };
  throwBolt(w, foe, from, lob(from, to, own.flies, own.weight), {
    kind: "pill", damage: own.damage, r: 0.12, lasts: 3, weight: own.weight,
    leaves: { kind: "pill", by: foe.id, r: pill.r, warn: pill.warn, lasts: pill.lasts, damage: pill.damage, every: null, push: 2.5 },
  });
}

function hasAttacked(foe: Blister): void {
  Object.assign(foe.own, { attacks: foe.own.attacks + 1, waits: BLISTER.waits.then, stubborn: false });
  moodOf(foe, "rest");
}

function think(w: World, foe: Blister, dt: number): void {
  const { own } = foe;
  const { hero } = w;
  const { spit: far, sting } = BLISTER;
  const gap = gapTo(w, foe);
  const to = headingTo(foe, hero);
  if (own.goesOn) {
    // A shot changes its mood after `takes` has answered: here it takes up again what it was doing.
    if (foe.mood === "flinch" || foe.mood === "stagger") [foe.mood, foe.t] = [own.goesOn.mood, own.goesOn.t + dt];
    own.goesOn = null;
  }
  if (own.poison > 0) {
    own.poison = Math.max(0, own.poison - dt);
    hero.slowed = Math.min(hero.slowed, BLISTER.poison.share);
  }
  own.gap = Math.max(0, own.gap - dt / BLISTER.closes);
  const arched = foe.mood === "windup" || foe.mood === "lunge" || (foe.mood === "rest" && own.stings);
  follow(foe, dt, arched && own.stings ? 1 : 0);
  if (foe.mood !== "rise") walkOn(foe, dt);
  const looks = foe.mood === "stagger" || foe.mood === "rise" || own.flees > 0 || (own.stings && arched) ? 0 : clamp(turnTo(foe.heading, to), -0.8, 0.8);
  own.gaze = near(own.gaze, looks, 0.08, dt);
  [foe.vx, foe.vz] = [0, 0];
  switch (foe.mood) {
    case "rise":
      if (foe.t >= blister.tune.rise) moodOf(foe, "chase");
      break;
    case "chase": {
      comeOn(w, foe, dt);
      own.waits -= dt;
      // While a level keeps it at 0 seconds it has no time to attack.
      if (own.flees > 0 || foe.t < 0.1 || !mayAttack(w, foe) || !sees(w, foe, hero, 0.5)) break;
      const near_ = own.waits < 0.6 && gap < (own.runs ? sting.nearing : sting.near) && Math.abs(hero.y - foe.y) < 1 && Math.abs(turnTo(foe.heading, to)) < 1.1;
      const spits = own.waits <= 0 && own.spits < BLISTER.spits[own.attacks > 1 ? 1 : 0]! && gap > far.from && gap < far.to;
      if (!near_ && !spits) break;
      [own.stings, own.got, own.slides, own.runs] = [near_, false, own.runs && near_ ? foe.pace.ahead : 0, false];
      moodOf(foe, "windup");
      tell(w, "windup", foe);
      break;
    }
    case "windup": {
      const { warns } = own.stings ? sting : far;
      if (foe.t < warns * 0.72) face(foe, to, dt, 0.13);
      // Its tail comes down before its bottle: whoever stands too near makes it creep backwards.
      if (own.stings && foe.t < BLISTER.keeps.until && gap < BLISTER.keeps.gap) go(foe, foe.heading, -1, 0, BLISTER.keeps.back);
      else if (own.slides > 0 && gap > BLISTER.keeps.gap + 0.2) go(foe, foe.heading, 1 - smooth(0, BLISTER.runs.skids, foe.t), 0, own.slides);
      if (foe.t < warns) break;
      moodOf(foe, "lunge");
      tell(w, "lunge", foe);
      break;
    }
    case "lunge": {
      if (!own.stings) {
        far.pops.forEach((when, i) => {
          if (passes(foe.t - dt, dt, when)) spit(w, foe, i);
        });
        face(foe, to, dt, 0.05);
        if (foe.t < far.lasts) break;
        own.spits++;
        foe.rests = far.rests;
        hasAttacked(foe);
        break;
      }
      if (foe.t <= sting.hits) {
        const dash = clamp((gap - reachOf(foe) + 0.1) / Math.max(dt, sting.hits - foe.t + dt), 0, sting.dash);
        go(foe, foe.heading, 1, 0, dash);
      } else if (!foe.struck) {
        foe.struck = true;
        own.got = isStung(w, foe) && hurt(w, sting.damage, foe, 3);
        if (own.got) own.poison = BLISTER.poison.seconds;
        const tip = inWorld(foe, bodyNow(foe, w).tip);
        blow(w, foe, tip);
      }
      if (foe.t < sting.lasts) break;
      own.spits = 0;
      foe.rests = own.got ? sting.pulls : sting.stuck;
      hasAttacked(foe);
      break;
    }
    case "rest":
      if (foe.t < foe.rests) break;
      own.stings = false;
      moodOf(foe, "chase");
      break;
    case "flinch":
      if (foe.t < 0.12) go(foe, foe.heading, 0.4);
      if (foe.t < blister.tune.flinch) break;
      own.stings = false;
      moodOf(foe, "chase");
      break;
    case "stagger":
      if (foe.t < blister.tune.stagger) break;
      own.stings = false;
      moodOf(foe, "chase");
      break;
    case "held":
  }
}

export const blister: FoeKind = {
  says: "Glass shields its amber until it rears to spit or sting — burst its packs at your peril.",
  tune: {
    ...PLAIN, radius: 0.42, weakRadius: 0.17, faces: 0, health: 140, speed: 2.9, tall: 0.75, ranged: true, rise: 1.25,
    near: BLISTER.spit.to, ring: 5.8, windup: BLISTER.spit.warns, lunge: BLISTER.spit.lasts, reach: 1.4, damage: BLISTER.sting.damage, rest: BLISTER.spit.rests, flinch: 0.3, stagger: 0.7, kick: 1.6,
  },
  shapes,
  starts(_, foe: Blister) {
    foe.own = {
      packs: BLISTER.packs, knots: [], yaws: [0, 0, 0, 0], gaze: 0, gap: 0, feet: [], gait: 0, stings: false, spits: 0, attacks: 0, got: false, waits: BLISTER.waits.first, runs: false, blind: 0, slides: 0, stubborn: true, goesOn: null,
      flees: 0, fled: 0, poison: 0,
    };
    lieStraight(foe);
  },
  think,
  takes(w, foe: Blister, { points, weak, by }) {
    const { own, mood, t } = foe;
    if (by !== "shot" || points <= 0) return points;
    if (weak) {
      const open = isOpen(foe);
      // Once it has been thrown over it makes its next attack, whatever meets it.
      if (!open || own.stubborn || mood === "stagger") own.goesOn = { mood, t };
      else own.stubborn = true;
      if (!open) w.events.push({ kind: "own", what: "blister-holds", ...inWorld(foe, along(bodyNow(foe, w).head, -BOTTLE)) });
      // What the level takes off a shot already, the glass does not take off once more.
      return open ? points : points * Math.min(1, BLISTER.opens.holds / (foe.guard ?? 1));
    }
    if (own.packs <= BLISTER.least || foe.health <= points) {
      // Only a pack that bursts makes it wince.
      own.goesOn = { mood, t };
      return points;
    }
    const { packs } = bodyNow(foe, w);
    const at = inWorld(foe, along(packs.at(-1)!, HALF));
    own.packs--;
    own.gap = 1;
    if (own.packs === BLISTER.least) [own.flees, own.fled] = [BLISTER.flees.metres, 0];
    w.events.push({ kind: "own", what: "blister-bursts", ...at });
    return points;
  },
  danger({ mood, t, own, struck }: Blister) {
    const { sting, spit: far } = BLISTER;
    if (own.stings) return mood === "windup" ? sting.warns - t + sting.hits : mood === "lunge" && !struck ? Math.max(0, sting.hits - t) : null;
    // Its pills are dangers of their own.
    return mood === "windup" ? far.warns - t + far.flies : null;
  },
  volumes(foe: Blister, w) {
    const { head, packs, tail } = bodyNow(foe, w);
    const ball = (at: Own3, r: number, more: Partial<Volume> = {}): Volume => ({ ...inWorld(foe, at), r, ...more });
    return [
      ball(along(head, -BOTTLE), 0.17, { weak: true }), ball(along(head, -MOUTH + 0.04), 0.1),
      ...packs.map((one, i) => ball(along(one, i ? HALF : 0), 0.16)), ball(along(tail, 0.1), 0.08),
    ];
  },
  doing({ mood, t, own, pace }: Blister) {
    const moves = isMoving({ pace });
    switch (mood) {
      case "chase": return { act: !moves ? "idle" : own.flees > 0 || own.runs ? "run" : "crawl", t: null };
      case "held": return { act: "idle", t: null };
      case "windup": return { act: own.stings ? "arch" : "windup", t };
      case "lunge": return { act: own.stings ? "sting" : "spit", t };
      case "rest": return { act: !own.stings ? "rest" : own.got ? "pulls" : "stuck", t };
      default: return { act: mood, t };
    }
  },
};
