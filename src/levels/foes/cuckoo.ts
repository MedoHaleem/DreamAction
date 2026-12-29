import { WEAPONS } from "../../arena/weapons";
import { castRay, carry, footing } from "../ground";
import { fell } from "../blows";
import { face, gapTo, go, hover, isMoving, mayAttack, wayTo } from "../minds";
import { ahead, clamp, type Foe, type FoeKind, headingTo, hurt, moodOf, PLAIN, passes, roomTo, smooth, type Spot, tell, turnTo, type Volume, type World } from "../world";
import { shapes } from "./cuckoo-shapes";

/**
 * The Cuckoo circles high before him, calls twice, and on the stroke of the second dives in a straight line through the
 * place where he was. A miss ends upside down with its beak in the floor. Shot through its gear in the dive, it goes
 * spinning away until it meets a wall. One dives at a time, and each on a beat of its own. None falls before its first
 * dive: a hit before that makes it come at once.
 */
export const CUCKOO = {
  /** How high above his floor and how far from him it circles, and how much this rises and sinks. */
  high: 3.6, ring: 6, sways: 0.25,
  /** Radians beside what he looks at within which it stays, and the seconds after which it dives from anywhere. */
  before: 1.05, patience: 3.4,
  /** How long it circles at least, before its first dive and before the others, and from how near to how far it dives. */
  shows: { first: 0.3, later: 1.1 }, from: 4.4, to: 7.8,
  /** Until its first dive one hit counts, and rouses it; for so long the next ones ring off its brass. */
  roused: 4,
  /** Its two calls. From the second its mark follows him, until it has taken aim: it dives through where he was then. */
  calls: [0.05, 0.36], aims: 0.62,
  /** It aims so high above his floor. */
  breast: 0.75,
  /** Seconds from the end of the warning until it has come down to him, from as far as it circles. */
  falls: 0.42,
  /** Longer than any dive that meets something. */
  longest: 1.05,
  /** Seconds of the act of diving, and those at its end in which it goes over on to its beak. */
  dive: 0.7, tips: 0.1,
  /** How near to his middle the beak or the breast hurts, his own width with it. */
  meets: 0.5,
  stuck: 1.4, free: 0.4, bounce: 0.55,
  /** Shot out of the dive: along the shot, upwards, how fast it falls, and the most seconds. */
  spin: { along: 9.5, up: 3.6, weight: 11, lasts: 1.5 },
} as const;

/** In its own metres: the middle of its body, the joint of its neck, the point of its beak, and its gear. */
export const BODY: Flat = [0.36, 0];
export const NECK: Flat = [0.515, 0.02];
export const BEAK: Flat = [0.52, 0.352];
const HEAD: Flat = [0.61, 0.05];
const GEAR: Flat = [0.367, 0.164];
/** Where the point of its beak is from the end of its first tenth of a second in the dive until it is out of the floor again: half its length deep in it. */
export const TIP: Flat = [-0.12, 0.4];
/** Up, and ahead. */
type Flat = readonly [up: number, ahead: number];

/** How its body is held: moved up and ahead from where it was modelled, tipped forwards, and its head against it. */
export interface Stance {
  up: number;
  forth: number;
  nod: number;
  neck: number;
}
const tipped = ([y, z]: Flat, about: Flat, by: number): Flat => {
  const [dy, dz, c, s] = [y - about[0], z - about[1], Math.cos(by), Math.sin(by)];
  return [about[0] + dy * c - dz * s, about[1] + dy * s + dz * c];
};
/** Where a point of the body, or of the head, is in this stance. */
function placed(p: Flat, { up, forth, nod, neck }: Stance, ofHead = false): Flat {
  const [y, z] = tipped(ofHead ? tipped(p, NECK, neck) : p, BODY, nod);
  return [y + up, z + forth];
}
/** The stance that holds the point of the beak at `TIP`, lifted out of it by `out`. */
export function onBeak(nod: number, neck: number, out = 0): Stance {
  const [y, z] = placed(BEAK, { up: 0, forth: 0, nod, neck }, true);
  return { nod, neck, up: TIP[0] - y + out, forth: TIP[1] - z };
}

type Key = readonly [second: number, stance: Stance];
const S = (nod: number, neck: number, up = 0, forth = 0): Stance => ({ nod, neck, up, forth });
function led(keys: readonly Key[], t: number): Stance {
  const next = keys.findIndex(([at]) => at > t);
  if (next <= 0) return keys[next === 0 ? 0 : keys.length - 1]![1];
  const [[t0, a], [t1, b]] = [keys[next - 1]!, keys[next]!];
  return mixed(a, b, smooth(t0, t1, t));
}
const mixed = (a: Stance, b: Stance, k: number): Stance => S(a.nod + (b.nod - a.nod) * k, a.neck + (b.neck - a.neck) * k, a.up + (b.up - a.up) * k, a.forth + (b.forth - a.forth) * k);

const HOVERS = S(0.12, -0.02);
const FLIES = S(0.34, -0.26);
/** Arched back, its breast bare, and its beak already on him. */
const DRAWN = S(-0.42, 0.58, 0.1, -0.13);
/** An arrow, though with its gear still in sight from where it goes. */
const DIVES = { nod: 1.32, neck: -0.74 } as const;
/** Just before the floor it goes over, so that its beak is there first. */
const LANDS = { nod: 1.95, neck: -0.98 } as const;
/** A handstand on its beak: its breast shows back to where it came from. */
const STANDS = { nod: 2.8, neck: -1.15 } as const;
/** Nailed to a wall it hangs from its beak like a coat, its breast against the boards. */
const HANGS = { nod: -0.12, neck: 0.16 } as const;

const KEYS: Readonly<Record<string, readonly Key[]>> = {
  rise: [[0, S(0.1, 0.1, 0, -0.42)], [0.12, S(0.1, 0.1, 0, -0.42)], [0.24, S(0.5, -0.45, 0.02, 0.16)], [0.36, S(-0.3, -0.12, 0, -0.03)], [0.5, S(0.22, -0.1, -0.04, 0.03)], [0.66, S(0.02, 0, 0.03, 0)], [0.9, HOVERS]],
  windup: [[0, FLIES], [0.07, S(-0.16, -0.2, 0.05, 0.02)], [0.18, S(0.14, 0.1, -0.02)], [0.3, S(0.3, 0.12, -0.05, 0.02)], [0.39, S(-0.24, -0.06, 0.05, 0)], [0.52, DRAWN], [0.66, S(-0.45, 0.6, 0.11, -0.14)], [0.7, S(-0.52, 0.64, 0.12, -0.18)]],
  bounce: [[0, S(0.7, -0.2, 0.05, 0.02)], [0.1, S(-0.75, 0.45, 0.06, -0.1)], [0.24, S(-1.05, 0.5, 0.02, -0.08)], [0.4, S(0.35, -0.1, -0.04, 0.02)], [0.55, FLIES]],
  flinch: [[0, FLIES], [0.06, S(-0.35, 0.5, -0.03, -0.07)], [0.15, S(-0.12, -0.2, -0.05, -0.03)], [0.25, FLIES]],
  stagger: [[0, FLIES], [0.09, S(-0.85, 0.6, -0.03, -0.14)], [0.26, S(-0.55, 0.75, -0.12, -0.1)], [0.42, S(0.5, 0.3, -0.16, 0.02)], [0.6, S(-0.25, -0.3, 0.02, -0.02)], [0.72, S(0.3, 0, 0.03, 0)], [0.85, FLIES]],
  death: [[0, HOVERS], [0.1, S(-0.6, 0.5, 0.03, -0.06)], [0.5, S(0.4, 0.3, -0.05, 0)]],
};

/** On its nail: how its body stands out from the wall, and its head against it. */
const NAILED: readonly Key[] = [
  [0, S(LANDS.nod, LANDS.neck)], [0.07, S(1.15, -1)], [0.2, S(-0.34, 0.36)], [0.31, S(0.2, -0.12)], [0.41, S(HANGS.nod, HANGS.neck)],
  [0.52, S(0.72, -0.62)], [0.58, S(0.66, -0.56)], [0.67, S(-0.3, 0.32)], [0.75, S(HANGS.nod, HANGS.neck)],
  [0.85, S(0.95, -0.84)], [0.91, S(0.9, -0.8)], [1, S(-0.32, 0.34)], [1.07, S(HANGS.nod, HANGS.neck)],
  [1.18, S(1.25, -1.1)], [1.28, S(1.18, -1.04)], [1.4, S(1.42, -1.24)],
];
/** Where its beak meets the chain, and how it stands as it does. */
const HACKED: Flat = [0.385, 0.1];
const HACK: readonly Key[] = [
  // The blow runs through all of it and throws it back; then it leans away, further and further, and stays there.
  [0, S(0.66, 0.28)], [0.05, S(0.74, 0.12)], [0.15, S(0.2, 0.1)], [0.26, S(0.3, 0.02)], [0.6, S(-0.46, -0.3)], [0.74, S(-0.56, -0.38)], [0.89, S(-0.6, -0.42)], [1, S(0.66, 0.28)],
];

/** Shivers like an arrow in a door, and comes to rest. */
const shivers = (t: number, much: number, soon: number): number => much * Math.exp(-t * soon) * Math.sin(t * 46);

/** How it holds itself at a moment of an act. The model and whatever shoots at it take it from here. */
export function stanceOf(act: string, t: number): Stance {
  switch (act) {
    case "dive": {
      const beak = onBeak(DIVES.nod, DIVES.neck);
      const from = KEYS.windup!.at(-1)![1];
      if (t < 0.14) return mixed(from, beak, smooth(0, 0.14, t));
      const over = smooth(CUCKOO.dive - CUCKOO.tips, CUCKOO.dive, t);
      return onBeak(DIVES.nod + (LANDS.nod - DIVES.nod) * over, DIVES.neck + (LANDS.neck - DIVES.neck) * over);
    }
    case "stuck": {
      // Its weight runs on over its beak, further than it can stay, and swings back.
      const over = clamp(t / 0.13, 0, 1);
      const swing = over < 1 ? LANDS.nod + (STANDS.nod + 0.2 - LANDS.nod) * Math.sin((over * Math.PI) / 2) : STANDS.nod + 0.2 * Math.cos((t - 0.13) * 11) * Math.exp(-(t - 0.13) * 5);
      const tug = tugAt(t);
      // Each pull lifts its breast, and lets it fall again.
      return onBeak(swing + shivers(t, 0.07, 7) + 0.16 * tug, LANDS.neck + (STANDS.neck - LANDS.neck) * smooth(0, 0.14, t) - 0.06 * tug, 0.03 * tug);
    }
    case "free": {
      const out = smooth(0, 0.1, t);
      return mixed(onBeak(STANDS.nod - 0.3 * out, STANDS.neck, 0.13 * out), mixed(S(-0.45, 0.2, 0.02, -0.05), FLIES, smooth(0.26, 0.4, t)), smooth(0.07, 0.27, t));
    }
    case "nailed": {
      // Its body runs up against the boards, drops, and swings from its beak. Each pull stands it out from the wall, and it claps back.
      const { nod, neck } = led(NAILED, t);
      return onBeak(nod + shivers(t, 0.12, 6), neck, 0);
    }
    case "off": {
      // It has pushed itself off with a kick, and falls backwards out of the wall.
      const out = smooth(0, 0.09, t);
      const last = NAILED.at(-1)![1];
      return mixed(onBeak(last.nod - 0.2 * out, last.neck, 0.03 * out), mixed(S(-0.7, 0.35, 0.03, -0.06), FLIES, smooth(0.22, 0.4, t)), smooth(0.05, 0.22, t));
    }
    case "hack": {
      // Upright at its chain: its beak strikes on the beat, and it draws back through all of the rest of it.
      const u = t % 1;
      const { nod, neck } = led(HACK, u);
      const [y, z] = placed(BEAK, S(HACK[0]![1].nod, HACK[0]![1].neck), true);
      const hits = 1 - smooth(0.05, 0.3, u) * (1 - smooth(0.9, 1, u));
      return S(nod, neck, HACKED[0] - y, HACKED[1] - z - 0.1 * (1 - hits));
    }
    case "fly": return FLIES;
    default: {
      const keys = KEYS[act];
      return keys ? led(keys, t) : HOVERS;
    }
  }
}
/** Three times it tries to pull its beak out, harder each time: 0 to 1. */
export const tugAt = (t: number): number => [[0.52, 0.55], [0.84, 0.75], [1.14, 1]].reduce((sum, [at, much]) => sum + much! * smooth(at! - 0.1, at!, t) * (1 - smooth(at! + 0.05, at! + 0.17, t)), 0);

// ---------- What it does ----------

export interface CuckooOwn {
  /** Why it does nothing for a while. */
  why: "stuck" | "nailed" | "bounce" | null;
  /** The level holds it at a chain, at which it hacks. */
  sits: boolean;
  /** Where he was as it took aim. */
  aim: Spot | null;
  /** Its way in the dive, or as it goes spinning. */
  way: { x: number; y: number; z: number };
  /** Seconds of its dive after which its beak will meet something. */
  lands: number;
  /** Whether it has ever dived, when it was first hit before that, and how long it has circled since its last attack. */
  dived: boolean;
  roused: number | null;
  circled: number;
  spins: boolean;
  /** Nobody draws a ring on the floor for whatever comes out of a door up in a wall. */
  hangs: true;
  chain?: number;
}
type Cuckoo = Foe<CuckooOwn>;

const says = (w: World, what: string, { x, y, z }: Spot): void => void w.events.push({ kind: "own", what: `cuckoo-${what}`, x, y, z });

/** Never two calls at once, and never two dives. */
const isFree = (w: World, foe: Foe): boolean => mayAttack(w, foe) && w.foes.every((other) => other === foe || other.who !== "cuckoo" || (other.mood !== "windup" && (other.mood !== "lunge" || other.t > 0.25)));

/** Whether nothing stands between its beak and him. */
function hasWay(w: World, foe: Foe): boolean {
  const to = { x: w.hero.x, y: w.hero.y + 1.2, z: w.hero.z };
  const [dx, dy, dz] = [to.x - foe.x, to.y - foe.y - 0.4, to.z - foe.z];
  const far = Math.hypot(dx, dy, dz);
  return roomTo(w, { x: foe.x, y: foe.y + 0.4, z: foe.z }, [dx / far, dy / far, dz / far], far) >= far - 0.05;
}
/** How high it can fly here: under a stair above it, lower. */
function highAt(w: World, foe: Foe): number {
  const wish = CUCKOO.high + CUCKOO.sways * Math.sin(w.dream * 2.1 + foe.id);
  const free = roomTo(w, { x: foe.x, y: w.hero.y + 1.4, z: foe.z }, [0, 1, 0], wish + 0.5);
  return Math.min(wish, free + 0.4);
}

function circles(w: World, foe: Cuckoo, dt: number): void {
  const { hero } = w;
  const gap = gapTo(w, foe);
  const to = headingTo(foe, hero);
  const way = wayTo(w, foe);
  hover(w, foe, highAt(w, foe), dt);
  const seen = foe.lost === 0;
  face(foe, seen ? to : way, dt, 0.16);
  // It swings to and fro before him: whoever looks away is flown after.
  const beside = turnTo(hero.yaw, headingTo(hero, foe));
  if (Math.abs(beside) > CUCKOO.before * 0.8) foe.side = beside > 0 ? 1 : -1;
  if (!seen) go(foe, way, 1);
  else {
    const inward = clamp((gap - CUCKOO.ring) * 0.9, -1, 1);
    go(foe, to, inward, foe.side * (0.85 - Math.abs(inward) * 0.4));
  }
  const { own } = foe;
  own.circled += dt;
  const roused = !own.dived && own.roused !== null;
  const shows = roused || Math.abs(beside) < CUCKOO.before || own.circled > CUCKOO.patience;
  // The dive falls on a beat, so the first call is seven tenths before one.
  const onBeat = passes(w.dream % 1, dt, 1 - cuckoo.tune.windup);
  if (!onBeat || !shows || !seen || own.circled < (own.dived ? CUCKOO.shows.later : CUCKOO.shows.first) || gap < CUCKOO.from || gap > CUCKOO.to || foe.y < hero.y + 2.2 || !isFree(w, foe) || !hasWay(w, foe)) return;
  moodOf(foe, "windup");
  own.aim = null;
  tell(w, "windup", foe);
}

/** The share of its speed that it lacks at first, and the seconds until it has it all. */
const [SLOW, GATHERS] = [0.45, 0.12];
/** Seconds until the point of its beak has come so far. */
const falling = (far: number): number => far / cuckoo.tune.lungeSpeed + (SLOW * GATHERS) / 2;

function dives(w: World, foe: Cuckoo, dt: number): void {
  const { hero } = w;
  const { own } = foe;
  const speed = cuckoo.tune.lungeSpeed * (1 - SLOW * (1 - smooth(0, GATHERS, foe.t)));
  const tip = ahead(foe, TIP[1], 0, TIP[0]);
  const breast = ahead(foe, 0, 0, 0.2);
  if (foe.t > 0.1 && !foe.struck) {
    for (const { x, y, z } of [tip, breast]) {
      if (Math.hypot(x - hero.x, z - hero.z) > CUCKOO.meets || y < hero.y - 0.1 || y > hero.y + 1.85 || !hurt(w, cuckoo.tune.damage, tip, 2.5)) continue;
      foe.struck = true;
      own.why = "bounce";
      foe.rests = CUCKOO.bounce;
      moodOf(foe, "rest");
      says(w, "bounce", tip);
      [foe.vx, foe.vz, foe.vy] = [0, 0, 1];
      return;
    }
  }
  // From behind its beak on, so that nothing thin is passed over.
  const { x, y, z } = own.way;
  const start = { x: tip.x - x * 0.35, y: tip.y - y * 0.35, z: tip.z - z * 0.35 };
  const { far, what } = castRay(w, [start.x, start.y, start.z], [x, y, z], 0.35 + speed * dt);
  if (foe.t > 0.1 && what) {
    const on = footing(w, { x: tip.x, y: tip.y + 0.4, z: tip.z }, 0.2);
    const floor = on !== null && Math.abs(on.y - (start.y + y * far)) < 0.12;
    [foe.vx, foe.vz, foe.vy] = [0, 0, 0];
    // Into a wall it goes as deep as `TIP` says for a floor.
    const goes = far - 0.35 + (floor ? 0 : -TIP[0]);
    foe.x += x * goes;
    foe.z += z * goes;
    foe.y = floor ? on.y : foe.y + y * goes;
    foe.on = floor ? on.floor : null;
    own.why = floor ? "stuck" : "nailed";
    foe.rests = CUCKOO.stuck + CUCKOO.free;
    moodOf(foe, "rest");
    says(w, own.why, ahead(foe, TIP[1], 0, 0));
    return;
  }
  [foe.vx, foe.vy, foe.vz] = [x * speed, y * speed, z * speed];
  // Over the depths there is nothing to stick in: it pulls up again.
  if (foe.t > CUCKOO.longest) moodOf(foe, "chase");
}

/** What is left of its way goes into a turn on the point of its beak, and struggling it goes round with him: its breast ends up on his side. */
function twists(w: World, foe: Cuckoo, dt: number): void {
  const at = ahead(foe, TIP[1]);
  face(foe, headingTo(w.hero, at), dt, 0.13 * smooth(0.04, 0.16, foe.t));
  const now = ahead(foe, TIP[1]);
  foe.x += at.x - now.x;
  foe.z += at.z - now.z;
}

function rests(w: World, foe: Cuckoo, dt: number): void {
  const { own } = foe;
  // Whoever holds it sets this mood anew in every step.
  own.sits = foe.rests === 1 && foe.t <= dt * 1.01;
  if (own.sits) return;
  if (own.why === "bounce") {
    const back = 1 - smooth(0.1, CUCKOO.bounce, foe.t);
    go(foe, foe.heading, -0.95 * back);
    foe.vy = 3.4 * back + 0.8;
  } else if (own.why !== null) {
    if (foe.t < CUCKOO.stuck) {
      // Its beak goes along with whatever floor it is in.
      foe.vy = 0;
      if (foe.on) carry(w, foe);
      if (own.why === "stuck") twists(w, foe, dt);
    } else {
      foe.on = null;
      go(foe, foe.heading, -0.45);
      foe.vy = 4.2 * smooth(0, 0.1, foe.t - CUCKOO.stuck);
    }
  } else hover(w, foe, highAt(w, foe), dt);
  if (foe.t < foe.rests) return;
  own.why = null;
  moodOf(foe, "chase");
}

/** Nothing holds it any more: it flies on as it was hit, turning over and over, until something stops it. */
function spins(w: World, foe: Cuckoo, dt: number): void {
  const { way } = foe.own;
  way.y -= CUCKOO.spin.weight * dt;
  [foe.vx, foe.vy, foe.vz] = [way.x, way.y, way.z];
  const speed = Math.hypot(way.x, way.y, way.z);
  const middle = { x: foe.x, y: foe.y + BODY[0], z: foe.z };
  const free = roomTo(w, middle, [way.x / speed, way.y / speed, way.z / speed], speed * dt + 0.36);
  if (free >= speed * dt + 0.36 && foe.t < CUCKOO.spin.lasts) return;
  says(w, "smash", middle);
  fell(w, foe, true, "shot");
}

export const cuckoo: FoeKind = {
  says: "Two calls before it dives straight through you — shoot its chest gear mid-flight to send it spinning.",
  tune: {
    ...PLAIN, radius: 0.32, weakRadius: 0.16, faces: 1, health: 20, speed: 5, tall: 0.9, flies: true, rise: 0.9, near: CUCKOO.to, ring: CUCKOO.ring,
    windup: 0.7, lunge: CUCKOO.longest, lungeSpeed: 13.5, reach: CUCKOO.meets, damage: 10, rest: CUCKOO.stuck, flinch: 0.25, stagger: 0.85, kick: 1.2, stops: 0,
  },
  shapes,
  starts(_, foe, own) {
    foe.own = { ...own, why: null, sits: false, aim: null, way: { x: 0, y: 0, z: 0 }, lands: Infinity, dived: false, roused: null, circled: 0, spins: false, hangs: true } satisfies CuckooOwn;
  },
  think(w, foe: Cuckoo, dt) {
    const { tune } = cuckoo;
    const { own } = foe;
    const { hero } = w;
    if (foe.mood !== "rest") own.sits = false;
    if (foe.mood !== "rest" && foe.mood !== "stagger") own.why = null;
    [foe.vx, foe.vz] = [0, 0];
    switch (foe.mood) {
      case "rise":
        foe.vy = 0;
        if (foe.t >= tune.rise) moodOf(foe, "chase");
        break;
      case "chase":
        circles(w, foe, dt);
        break;
      case "windup": {
        if (foe.t < CUCKOO.aims) face(foe, headingTo(foe, hero), dt, 0.25);
        // It sets itself right: neither too near nor too far, and a little higher.
        go(foe, foe.heading, clamp((gapTo(w, foe) - CUCKOO.ring) * 0.6, -0.5, 0.35) - 0.12 * smooth(0.4, 0.6, foe.t));
        hover(w, foe, Math.min(highAt(w, foe) + 0.15, CUCKOO.high + 0.3), dt);
        if (foe.t >= CUCKOO.aims) own.aim ??= { x: hero.x, y: hero.y + CUCKOO.breast, z: hero.z };
        if (foe.t < tune.windup) break;
        const aim = own.aim!;
        foe.heading = headingTo(foe, aim);
        const from = ahead(foe, TIP[1], 0, TIP[0]);
        const [dx, dy, dz] = [aim.x - from.x, aim.y - from.y, aim.z - from.z];
        const far = Math.hypot(dx, dy, dz) || 1;
        own.way = { x: dx / far, y: dy / far, z: dz / far };
        const range = cuckoo.tune.lungeSpeed * CUCKOO.longest;
        const met = castRay(w, [from.x, from.y, from.z], [own.way.x, own.way.y, own.way.z], range);
        own.lands = met.what ? falling(met.far) : Infinity;
        [own.dived, own.circled] = [true, 0];
        moodOf(foe, "lunge");
        tell(w, "lunge", foe);
        break;
      }
      case "lunge":
        dives(w, foe, dt);
        break;
      case "rest":
        rests(w, foe, dt);
        break;
      case "flinch":
        foe.vy = -0.8;
        if (foe.t >= tune.flinch) moodOf(foe, "chase");
        break;
      case "stagger":
        if (own.spins) {
          spins(w, foe, dt);
          break;
        }
        // It drops like a stone, and catches itself.
        foe.vy = foe.y > hero.y + 0.6 ? -3.2 * smooth(0, 0.15, foe.t) * (1 - smooth(0.4, 0.62, foe.t)) : 0;
        if (foe.t >= tune.stagger) moodOf(foe, "chase");
        break;
      case "held":
    }
  },
  doing(foe: Cuckoo, w) {
    const { mood, t, own } = foe;
    switch (mood) {
      case "rise": case "windup": case "flinch": return { act: mood, t };
      // However far it has to go, the last tenth of a second of the act belongs to the floor.
      case "lunge": return { act: "dive", t: own.lands - t < CUCKOO.tips ? Math.min(CUCKOO.dive, CUCKOO.dive - (own.lands - t)) : Math.min(t, CUCKOO.dive - CUCKOO.tips) };
      case "stagger": return { act: own.spins ? "spin" : "stagger", t };
      case "rest":
        if (own.sits) return { act: "hack", t: w.dream % 1 };
        if (own.why === "bounce") return { act: "bounce", t };
        if (own.why !== null) return t < CUCKOO.stuck ? { act: own.why, t } : { act: own.why === "stuck" ? "free" : "off", t: t - CUCKOO.stuck };
        return { act: "idle", t: null };
      default: return { act: mood === "chase" && isMoving(foe) ? "fly" : "idle", t: null };
    }
  },
  takes(w, foe: Cuckoo, blow, way) {
    const { own } = foe;
    if (!own.dived && blow.by === "shot") {
      // Whoever comes out of a door gets to show what it is for. The first hit knocks it about; then it comes for him.
      if (own.roused !== null && w.dream - own.roused < CUCKOO.roused) {
        says(w, "rings", { x: foe.x, y: foe.y + BODY[0], z: foe.z });
        return 0;
      }
      own.roused ??= w.dream;
      return Math.min(blow.weak ? blow.points / WEAPONS[w.hero.weapon].weak : blow.points, Math.max(0, foe.health - 1));
    }
    if (foe.mood !== "lunge" || !blow.weak || blow.by !== "shot") return blow.points;
    // Its gear is shot out of it in full flight: that is its end, though not yet.
    const { along, up } = CUCKOO.spin;
    const flat = Math.hypot(way[0], way[2]) || 1;
    own.spins = true;
    own.way = { x: (way[0] / flat) * along, y: up, z: (way[2] / flat) * along };
    moodOf(foe, "stagger");
    return Math.min(blow.points, foe.health - 1);
  },
  aloft: (foe: Cuckoo) => foe.own.spins,
  danger: ({ mood, t }) => (mood === "windup" ? cuckoo.tune.windup - t + CUCKOO.falls : mood === "lunge" && t < CUCKOO.falls + 0.1 ? Math.max(0, CUCKOO.falls - t) : null),
  volumes(foe: Cuckoo, w): Volume[] {
    const { act, t } = cuckoo.doing(foe, w);
    const stance = stanceOf(act, t ?? 0);
    const at = (p: Flat, ofHead = false): Spot => {
      const [up, forth] = placed(p, stance, ofHead);
      return ahead(foe, forth, 0, up);
    };
    const balls: Volume[] = [{ ...at(BODY), r: 0.2 }, { ...at(HEAD, true), r: 0.17 }];
    const gear = at(GEAR);
    // Its breast has to be turned to him.
    const [up, forth] = [-Math.sin(stance.nod), Math.cos(stance.nod)];
    const [dx, dy, dz] = [w.hero.x - gear.x, w.hero.y + 1.5 - gear.y, w.hero.z - gear.z];
    const turned = (dx * Math.sin(foe.heading) * forth + dy * up + dz * Math.cos(foe.heading) * forth) / (Math.hypot(dx, dy, dz) || 1);
    if (turned > 0.12) balls.push({ ...gear, r: 0.15, weak: true });
    return balls;
  },
};
