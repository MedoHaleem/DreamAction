import { footing } from "../ground";
import { face, gapTo, go, hover, isMoving, mayAttack, wayTo } from "../minds";
import {
  ahead, clamp, type Foe, type FoeKind, flatGap, floorAt, headingTo, hurt, leadOn, moodOf, near, PLAIN, roomTo, sees, smooth, type Spot, tell, turnTo, type Volume, type World,
} from "../world";
import { shapes } from "./kite-shapes";

/**
 * The Kite: a child's kite that nobody holds. It circles above him on a string that leads down to a peg in the ground, lying flat
 * on the wind, and its knot is dark then and its paper lets half of every shot through. It tips up, rattles, and swoops through
 * his place with the hook of its tail. Two answers: hit the knot from the moment it tips up until it has rested, and it drops and
 * lies open for a moment; or follow the string down and shoot the peg, and it drops, lies open longer, and flies free from then
 * on, lower, slower and with its knot alight.
 *
 * A level may say in `own`:
 *   `peg: { x, y, z }`   where the string leads to; y is the floor there. Left out: the floor below the place where it arrives.
 *   `string: 9`          metres from the peg to its knot. It never comes further, so he can walk out of its circle: it reaches
 *                        about a metre less than this over the ground, and swoops at nobody who stands beyond.
 * Set the peg where he can see it from the fight, at least two metres from walls, and not behind the kite's own back.
 * With a `y` in its arrival it unfolds up there; without one it lies on the floor like a lost toy and is jerked up.
 */
export const KITE = {
  /** How high above his floor its lower end is as it circles, how far from him, and how much both sway. A free one flies lower. */
  high: { held: 3.4, free: 1.9 }, sways: 0.2, ring: 4.4,
  string: 9,
  /** Over the ground, on its string and without it. */
  speed: { held: 4.4, free: 3.1 },
  /** Radians beside what he looks at within which it attacks, and the seconds after which it does so from anywhere; how long it circles before. */
  before: 1.1, patience: 4.2, circles: { first: 0.9, then: 1.5 },
  from: 2.4, to: 6.4,
  /** Seconds in its warning: its knot lies open, and it has taken aim. It aims where he will be, by this share. */
  opens: 0.16, aims: 0.72, leads: 0.6,
  /** Seconds of the swoop until its hook is there, and until it has climbed again; how much slower a free one goes through it. */
  hits: 0.4, swoop: 0.95, slower: 0.78,
  /** How high above his floor its lower end passes, and how far it runs on behind his place. */
  low: 2.08, on: 3,
  /** How near to his middle the hook hurts, his own width with it. */
  meets: 0.58,
  /** It rests for so long, and its knot lies open for so long of that. */
  rests: 1.2, bare: 1.05,
  /** Seconds in which it flutters down, lies there (after a hit in its knot, after its string is cut), and gets up again. */
  falls: 0.8, lies: { torn: 1.3, cut: 2.5 }, mends: 0.5,
  /** Points that the peg stands, how big it is to a shot, and how high its middle. */
  peg: { holds: 30, r: 0.24, up: 0.24 },
  /** The share of a shot at its paper that it feels while it circles on its string. */
  paper: 0.5,
  /** The share of a shot in its knot that it feels while it lies there: so it gets up once more after its string is cut. */
  lying: 0.5,
} as const;

// ---------- How it holds itself ----------

/** Its knot, about which it turns, in its own metres; zero is the lower end of its long stick. */
export const KNOT = [0, 0.75, 0.125] as const;
/** Down its tail from the end of the stick: where each piece of it is hung up, the hook last, and the point of the hook. */
export const TAIL = [0, 0.1, 0.231, 0.362, 0.493, 0.624, 0.765] as const;
const TIP = 0.93;

/** Moved up and ahead; tipped forwards, and its left side up; its tail against the stick, forwards, and each piece more than the last; the tail turned to its left; how large its hook is. */
export interface Stance { up: number; forth: number; nod: number; roll: number; tail: number; curl: number; twist: number; hook: number }
const S = (nod: number, more: Partial<Stance> = {}): Stance => ({ up: 0, forth: 0, nod, roll: 0, tail: nod, curl: 0, twist: 0, hook: 1, ...more });

/** How far it has to come down so that the end of its stick touches the floor. */
const onFloor = (nod: number): number => 0.02 - KNOT[1] + KNOT[1] * Math.cos(nod) - KNOT[2] * Math.sin(nod);
/** Lying with its face up and to him, and its tail before it on the floor. */
const L = (nod: number, more: Partial<Stance> = {}): Stance => S(nod, { up: onFloor(nod), tail: Math.PI / 2 + nod, ...more });

const HOVERS = S(0.36);
/** Flat on the wind, its tail behind it. */
const GLIDES = S(1.02, { tail: 0.22, curl: 0.05 });
const DRIFTS = S(0.24, { tail: 0.3 });
/** Reared up, its whole face down to him, for he sees it from below; its hook raised beside it like a sting. */
const TIPPED = S(0.3, { up: 0.12, forth: -0.14, tail: -1.45, curl: -0.16, twist: 1.3, hook: 1.6 });
/** Drawn back as far as it goes. */
const DRAWN: Stance = { ...TIPPED, nod: 0.02, up: 0.2, forth: -0.26, tail: -1.65, curl: -0.18 };
const LIES = L(-1.02);

type Key = readonly [second: number, stance: Stance];
const KEYS: Readonly<Record<string, readonly Key[]>> = {
  rise: [[0, L(-1.42)], [0.16, L(-1.42)], [0.36, S(-0.5, { tail: 0.2, curl: 0.05 })], [0.62, S(0.62, { tail: 0.1, curl: 0.04 })], [0.86, S(0.2, { tail: 0.42 })], [1.1, HOVERS]],
  // First it lies down on the wind altogether, then all of it rears up and stands there.
  windup: [[0, S(0.9, { tail: 0.2, curl: 0.05 })], [0.17, S(1.2, { up: -0.1, forth: 0.1, tail: 0.5, curl: 0.09 })], [0.44, TIPPED], [0.53, { ...TIPPED, nod: 0.2, tail: -1.55 }], [0.64, TIPPED], [KITE.aims, { ...TIPPED, nod: 0.26 }], [0.9, DRAWN]],
  swoop: [
    [0, DRAWN], [0.14, S(0.66, { tail: -1.1, curl: -0.14, twist: 0.5, hook: 1.6 })], [0.27, S(0.5, { tail: -0.55, curl: -0.1, hook: 1.55 })],
    // The hook comes through under it on the very moment, and carries the rest along.
    [KITE.hits, S(-0.25, { tail: 0.36, curl: 0.09, hook: 1.6 })], [0.49, S(-0.52, { tail: 0.95, curl: 0.15, hook: 1.5 })], [0.68, S(-0.12, { tail: 0.3, curl: 0.02, hook: 1.2 })], [KITE.swoop, S(0.42, { tail: 0.1 })],
  ],
  rest: [[0, S(0.42, { tail: 0.1 })], [0.2, S(0.1, { roll: 0.34, tail: -0.3, curl: -0.05 })], [0.46, S(-0.12, { roll: -0.22, tail: 0.24, curl: 0.05, up: -0.08 })], [0.74, S(0.1, { roll: 0.12, tail: 0, up: -0.04 })], [0.98, S(0.06, { roll: -0.05, tail: 0.12 })], [KITE.rests, S(0.5, { tail: 0.3 })]],
  flinch: [[0, S(0.8, { tail: 0.4 })], [0.1, S(0.42, { roll: 0.2, tail: 0.55, up: -0.05 })], [0.26, S(0.7, { tail: 0.36 })]],
  stagger: [[0, S(0.3, { tail: 0.2 })], [0.15, S(-0.5, { roll: 0.35, tail: 0.5, curl: 0.05 })], [0.38, S(0.45, { roll: -0.42, tail: -0.1, up: -0.12 })], [0.6, S(0, { roll: 0.15, tail: 0.25 })], [0.8, HOVERS]],
  // As a leaf comes down: over to one side, over to the other, and flat.
  tumble: [[0, S(0.1, { tail: 0 })], [0.14, S(-0.55, { roll: 0.3, tail: 0.15, curl: 0.06 })], [0.34, S(0.45, { roll: -0.75, tail: -0.35, curl: -0.06 })], [0.55, S(-0.5, { roll: 0.6, tail: 0.5, curl: 0.06 })], [0.72, S(-1.05, { roll: 0.05, tail: 0.5, up: -0.12 })], [KITE.falls, L(-1.24)]],
  mend: [[0, LIES], [0.12, L(-1.2)], [0.3, S(-0.2, { tail: 0.5, curl: 0.06 })], [KITE.mends, S(0.3)]],
  death: [[0, S(0.2)], [0.1, S(-0.6, { tail: 0.5, curl: 0.12 })], [0.45, S(0.7, { roll: 0.5, tail: -0.2, up: -0.3 })], [0.9, S(1.3, { roll: 0.9, tail: 0.2, up: -0.7 })]],
};
/** One curve through all keys: it stops only where it turns back. */
function flow(keys: readonly Key[], of: keyof Stance, t: number): number {
  const last = keys.length - 1;
  if (t <= keys[0]![0]) return keys[0]![1][of];
  if (t >= keys[last]![0]) return keys[last]![1][of];
  const i = keys.findIndex(([at]) => at > t) - 1;
  const rise = (n: number): number => (keys[n + 1]![1][of] - keys[n]![1][of]) / (keys[n + 1]![0] - keys[n]![0]);
  const speed = (n: number): number => {
    if (n === 0 || n === last || rise(n - 1) * rise(n) <= 0) return 0;
    return (2 * rise(n - 1) * rise(n)) / (rise(n - 1) + rise(n));
  };
  const long = keys[i + 1]![0] - keys[i]![0];
  const x = (t - keys[i]![0]) / long;
  const [x2, x3] = [x * x, x * x * x];
  return keys[i]![1][of] * (2 * x3 - 3 * x2 + 1) + speed(i) * long * (x3 - 2 * x2 + x) + keys[i + 1]![1][of] * (3 * x2 - 2 * x3) + speed(i + 1) * long * (x3 - x2);
}
const FIELDS = Object.keys(HOVERS) as (keyof Stance)[];

/** How it holds itself at a moment of an act; `bank` is how far it leans into its circle. Its model and whatever shoots at it take it from here. */
export function stanceOf(act: string, t: number, bank = 0): Stance {
  if (act === "glide") return { ...GLIDES, roll: bank };
  if (act === "drift") return DRIFTS;
  if (act === "lie") {
    // It fills with wind and heaves, and falls back, weaker each time.
    const heaves = 0.2 * Math.max(0, Math.sin(t * 6.2 - 0.6)) ** 2 * (1 - 0.18 * t);
    return L(-1.24 + 0.22 * smooth(0, 0.3, t) + heaves);
  }
  const keys = KEYS[act];
  return keys ? (Object.fromEntries(FIELDS.map((of) => [of, flow(keys, of, t)])) as unknown as Stance) : HOVERS;
}

/** Where a point of its body is in that stance, in its own metres. */
function placed([x, y, z]: readonly [number, number, number], { up, forth, nod, roll }: Stance): [left: number, up: number, ahead: number] {
  const [dy, dz] = [y - KNOT[1], z - KNOT[2]];
  const [tall, deep] = [dy * Math.cos(nod) - dz * Math.sin(nod), dy * Math.sin(nod) + dz * Math.cos(nod)];
  return [x * Math.cos(roll) - tall * Math.sin(roll), KNOT[1] + up + x * Math.sin(roll) + tall * Math.cos(roll), KNOT[2] + forth + deep];
}
type Placed = Pick<Foe, "x" | "y" | "z" | "heading">;
const spotOf = (foe: Placed, p: readonly [number, number, number], stance: Stance): Spot => {
  const [left, up, forth] = placed(p, stance);
  return ahead(foe, forth, left, up);
};
/** The point of its hook, as long as its tail is not turned aside. */
function hookOf(foe: Placed, stance: Stance): Spot {
  let [y, z, turn] = [0, 0, stance.tail];
  TAIL.forEach((from, i) => {
    const long = i + 1 < TAIL.length ? TAIL[i + 1]! - from : (TIP - from) * stance.hook;
    [y, z] = [y - Math.cos(turn) * long, z + Math.sin(turn) * long];
    turn += stance.curl;
  });
  return spotOf(foe, [0, y, z], stance);
}
export const knotOf = (foe: Placed, stance: Stance): Spot => spotOf(foe, KNOT, stance);

// ---------- What it does ----------

interface Swoop {
  from: Spot;
  heading: number;
  /** Metres until its hook is where he was seen to go, and the height at which it passes there. */
  long: number;
  low: number;
}
export interface KiteOwn {
  peg: Spot;
  string: number;
  cut: boolean;
  /** Points that the peg still stands. */
  holds: number;
  /** Seconds since it was brought down, or null; how long it lies there this time, where, and from how high it fell. */
  down: number | null;
  lies: number;
  lands: Spot;
  fell: Spot;
  /** Seconds it has circled since its last attack, and whether it has attacked yet. */
  circled: number;
  tried: boolean;
  /** Seconds for which something has kept it from circling on. */
  stopped: number;
  bank: number;
  /** Whether it hangs at the end of its string, because he stands beyond. */
  strains: boolean;
  /** Whether it is on its way over him to the side where its string lets it circle. */
  crosses: boolean;
  aim: Spot | null;
  swoop: Swoop | null;
}
type Kite = Foe<KiteOwn>;

const says = (w: World, what: string, { x, y, z }: Spot): void => void w.events.push({ kind: "own", what: `kite-${what}`, x, y, z });
const paceOf = ({ own }: Kite): number => (own.cut ? KITE.slower : 1);

/** Its height over him here: under a roof lower. */
function highAt(w: World, foe: Kite): number {
  const wish = (foe.own.cut ? KITE.high.free : KITE.high.held) + KITE.sways * Math.sin(w.dream * 1.7 + foe.id);
  const free = roomTo(w, { x: foe.x, y: w.hero.y + 1.4, z: foe.z }, [0, 1, 0], wish + 0.4) + 1.4 - kite.tune.tall - 0.1;
  return Math.max(0.4, Math.min(wish, free));
}
/** How far from its peg it can be over the ground, at a height. */
const reachAt = ({ own }: Kite, y: number): number => Math.sqrt(Math.max(1, own.string ** 2 - (y + KNOT[1] - own.peg.y) ** 2));
/** The nearest place to this one that its string lets it go to. */
function held(foe: Kite, to: Spot): Spot {
  const { own } = foe;
  if (own.cut) return to;
  const [far, reach] = [flatGap(own.peg, to), reachAt(foe, to.y) - 0.15];
  if (far <= reach) return to;
  return { x: own.peg.x + ((to.x - own.peg.x) * reach) / far, y: to.y, z: own.peg.z + ((to.z - own.peg.z) * reach) / far };
}
/** It goes to a place within this step. */
function goesTo(foe: Kite, to: Spot, dt: number, most = 18): void {
  if (dt <= 0) return;
  const [dx, dy, dz] = [(to.x - foe.x) / dt, (to.y - foe.y) / dt, (to.z - foe.z) / dt];
  const k = Math.min(1, most / (Math.hypot(dx, dy, dz) || 1));
  [foe.vx, foe.vy, foe.vz] = [dx * k, dy * k, dz * k];
}
/** Whatever it had in mind: no further than its string goes. */
function heldBack(foe: Kite, dt: number): void {
  if (foe.own.cut || dt <= 0) return;
  const next = { x: foe.x + (foe.vx + foe.kx) * dt, y: foe.y + foe.vy * dt, z: foe.z + (foe.vz + foe.kz) * dt };
  const may = held(foe, next);
  if (may === next) return;
  [foe.vx, foe.vz] = [(may.x - foe.x) / dt - foe.kx, (may.z - foe.z) / dt - foe.kz];
}

/** Whether he stands where its hook can come. */
const isWithin = (foe: Kite, at: Spot): boolean => foe.own.cut || flatGap(foe.own.peg, at) < reachAt(foe, at.y + KITE.low) - 0.4;
/** Never two of them at once. */
const isFree = (w: World, foe: Kite): boolean => mayAttack(w, foe) && w.foes.every((other) => other === foe || other.who !== "kite" || (other.mood !== "windup" && (other.mood !== "lunge" || other.t > KITE.hits + 0.1)));

function circles(w: World, foe: Kite, dt: number): void {
  const { own } = foe;
  const { hero } = w;
  const gap = gapTo(w, foe);
  const to = headingTo(foe, hero);
  const way = wayTo(w, foe);
  const seen = sees(w, foe, hero);
  // On its string it waits for him where it is; only a free one comes after him, and can lose him.
  if (!own.cut) foe.lost = 0;
  hover(w, foe, highAt(w, foe), dt);
  const speed = own.cut ? KITE.speed.free : KITE.speed.held;
  own.strains = !isWithin(foe, hero);
  const inward = clamp((gap - KITE.ring) * 0.8, -1, 1);
  // Pressed between him and the end of its string it flies back over his head.
  own.crosses = !own.cut && !own.strains && (own.crosses ? gap < KITE.from + 0.8 || flatGap(own.peg, foe) > flatGap(own.peg, hero) : gap < KITE.from && flatGap(own.peg, foe) > reachAt(foe, foe.y) - 0.6);
  if (own.crosses && flatGap(own.peg, foe) < 0.6) own.crosses = false;
  if (own.crosses) go(foe, headingTo(foe, own.peg), 1, 0, speed);
  else if (own.strains) go(foe, to, gap > 1.5 ? 1 : 0, 0, speed);
  else if (!seen) go(foe, own.cut ? way : headingTo(foe, own.peg), own.cut ? 1 : 0.4, 0, speed);
  else go(foe, to, inward, foe.side * (1 - 0.5 * Math.abs(inward)), speed);
  const aside = !own.strains && !own.crosses && seen;
  // A wall, or the end of its string: then the other way round.
  own.stopped = aside && Math.hypot(foe.pace.ahead, foe.pace.left) < speed * 0.35 ? own.stopped + dt : 0;
  if (own.stopped > 0.35) [foe.side, own.stopped] = [foe.side === 1 ? -1 : 1, 0];
  heldBack(foe, dt);
  const flat = aside && !own.cut && Math.hypot(foe.vx, foe.vz) > 1;
  face(foe, flat ? Math.atan2(foe.vx, foe.vz) : seen ? to : way, dt, 0.1);
  own.bank = near(own.bank, flat ? -0.42 * foe.side : 0, 0.14, dt);

  own.circled += dt;
  const { first, then } = KITE.circles;
  const shows = Math.abs(turnTo(hero.yaw, headingTo(hero, foe))) < KITE.before || own.circled > KITE.patience;
  if (!shows || !seen || own.strains || own.circled < (own.tried ? then : first) || gap < KITE.from || gap > KITE.to || !isFree(w, foe)) return;
  moodOf(foe, "windup");
  [own.aim, own.tried] = [null, true];
  tell(w, "windup", foe);
}

function tips(w: World, foe: Kite, dt: number): void {
  const { own } = foe;
  own.bank = near(own.bank, 0, 0.08, dt);
  const to = own.aim ?? w.hero;
  face(foe, headingTo(foe, to), dt, 0.22);
  // A little back, and a little up: whoever sees it so has half a second.
  go(foe, headingTo(foe, to), gapTo(w, foe) > KITE.to - 0.6 ? 0.3 : -0.16, 0, KITE.speed.held);
  hover(w, foe, own.cut ? Math.min(KITE.low + 0.25, highAt(w, foe) + 0.6) : highAt(w, foe) + 0.1, dt);
  heldBack(foe, dt);
  if (foe.t >= KITE.aims) own.aim ??= leadOn(w, kite.tune.windup - foe.t + KITE.hits / paceOf(foe), KITE.leads);
  if (foe.t < kite.tune.windup) return;
  const aim = own.aim!;
  foe.heading = headingTo(foe, aim);
  const stance = stanceOf("swoop", KITE.hits);
  const leads = flatGap(foe, hookOf(foe, stance));
  own.swoop = { from: { x: foe.x, y: foe.y, z: foe.z }, heading: foe.heading, long: Math.max(0.4, flatGap(foe, aim) - leads), low: Math.min(foe.y, aim.y + KITE.low) };
  own.circled = 0;
  moodOf(foe, "lunge");
  tell(w, "lunge", foe);
}

/** Where it is so many seconds into its swoop: faster and faster until its hook is there, and then it lets itself be carried up again. */
function alongSwoop({ from, heading, long, low }: Swoop, t: number): Spot {
  const [k, after] = [Math.min(1, t / KITE.hits), clamp((t - KITE.hits) / (KITE.swoop - KITE.hits), 0, 1)];
  const far = long * (0.65 * k + 0.35 * k * k) + KITE.on * (1 - (1 - after) ** 2);
  const y = t < KITE.hits ? from.y + (low - from.y) * smooth(0, 1, k) : low + (Math.max(from.y - 0.5, low) - low) * smooth(0, 1, after);
  return { x: from.x + Math.sin(heading) * far, y, z: from.z + Math.cos(heading) * far };
}
function swoops(w: World, foe: Kite, dt: number): void {
  const { hero } = w;
  const { own } = foe;
  const [t, pace] = [foe.t * paceOf(foe), paceOf(foe)];
  const [was, to] = [held(foe, alongSwoop(own.swoop!, t - dt * pace)), held(foe, alongSwoop(own.swoop!, t))];
  if (!foe.struck && t > KITE.hits - 0.09 && t < KITE.hits + 0.09) {
    const hook = hookOf({ ...to, heading: foe.heading }, stanceOf("swoop", t));
    if (flatGap(hook, hero) < KITE.meets && hook.y > hero.y - 0.1 && hook.y < hero.y + 1.95 && hurt(w, kite.tune.damage, hook, 3.5)) {
      foe.struck = true;
      says(w, "hooks", hook);
    }
  }
  // Nothing holds paper up that has met a wall.
  if (flatGap(foe, was) > 0.8) {
    says(w, "bumps", foe);
    return rests(foe);
  }
  goesTo(foe, to, dt);
  if (t >= KITE.swoop) rests(foe);
}
function rests(foe: Kite): void {
  foe.rests = KITE.rests;
  moodOf(foe, "rest");
}

/** The floor it comes down on: below it, or where there is none, on the way back to its peg. */
function landing(w: World, foe: Kite): Spot {
  for (let i = 0; i <= 10; i++) {
    const at = { x: foe.x + ((foe.own.peg.x - foe.x) * i) / 10, y: foe.y + 0.2, z: foe.z + ((foe.own.peg.z - foe.z) * i) / 10 };
    const on = footing(w, at, 0.2);
    if (on && on.y > w.hero.y - 3) return { x: at.x, y: on.y, z: at.z };
  }
  return { x: w.hero.x, y: w.hero.y, z: w.hero.z };
}
function drops(w: World, foe: Kite, lies: number): void {
  const { own } = foe;
  [own.lands, own.fell, own.lies, own.swoop] = [landing(w, foe), { x: foe.x, y: foe.y, z: foe.z }, lies, null];
  // One that lies there already stays there for its new time.
  own.down = own.down !== null && own.down >= KITE.falls ? KITE.falls : 0;
  [own.circled, own.bank, foe.lost] = [0, 0, 0];
  moodOf(foe, "stagger");
}
/** Its string is cut, by whatever cut it. */
function cut(w: World, foe: Kite): void {
  const { own } = foe;
  own.cut = true;
  says(w, "cut", { ...own.peg, y: own.peg.y + KITE.peg.up });
  drops(w, foe, KITE.lies.cut);
}
/** One step of lying in the street like any other litter. The answer says whether it still does. */
function lies(w: World, foe: Kite, dt: number): boolean {
  const { own } = foe;
  if (own.down === null) return false;
  const before = own.down;
  const t = (own.down += dt);
  if (foe.mood !== "stagger") moodOf(foe, "stagger");
  if (t < KITE.falls) {
    const k = t / KITE.falls;
    const sway = Math.sin(k * Math.PI * 2) * 0.55 * (1 - k);
    face(foe, headingTo(foe, w.hero), dt, 0.08);
    goesTo(foe, {
      x: own.fell.x + (own.lands.x - own.fell.x) * k + Math.cos(foe.heading) * sway, y: own.lands.y + (own.fell.y - own.lands.y) * (1 - k ** 1.5), z: own.fell.z + (own.lands.z - own.fell.z) * k - Math.sin(foe.heading) * sway,
    }, dt);
    return true;
  }
  if (before < KITE.falls) says(w, "lands", own.lands);
  if (t < KITE.falls + own.lies) {
    if (dt > 0) foe.vy = clamp((floorAt(w, foe, 0.5) - foe.y) / dt, -6, 6);
    return true;
  }
  hover(w, foe, highAt(w, foe) * smooth(0, KITE.mends, t - KITE.falls - own.lies), dt);
  if (t < KITE.falls + own.lies + KITE.mends) return true;
  own.down = null;
  moodOf(foe, "chase");
  return false;
}

function think(w: World, foe: Kite, dt: number): void {
  const { own } = foe;
  [foe.vx, foe.vz] = [0, 0];
  // Whatever bursts beside the peg pulls it out as well.
  if (!own.cut && foe.mood !== "rise" && w.events.some((event) => event.kind === "splash" && Math.hypot(event.x - own.peg.x, event.y - own.peg.y, event.z - own.peg.z) < event.radius * 0.6)) cut(w, foe);
  if (lies(w, foe, dt)) return;
  switch (foe.mood) {
    case "rise":
      face(foe, headingTo(foe, w.hero), dt, 0.06);
      // Jerked up by its string, all the way to where it flies.
      foe.vy = dt > 0 ? (foe.home.y + (highAt(w, foe) - foe.home.y) * smooth(0.2, kite.tune.rise, foe.t) - foe.y) / dt : 0;
      heldBack(foe, dt);
      if (foe.t >= kite.tune.rise) moodOf(foe, "chase");
      return;
    case "chase": return circles(w, foe, dt);
    case "windup": return tips(w, foe, dt);
    case "lunge": return swoops(w, foe, dt);
    case "rest": {
      // Its way runs out, it wheels round, and hangs there with its face to him.
      go(foe, foe.own.swoop?.heading ?? foe.heading, 1 - smooth(0, 0.4, foe.t), 0, 1.6);
      if (foe.t > 0.08) face(foe, headingTo(foe, w.hero), dt, 0.13);
      hover(w, foe, highAt(w, foe) - 0.5 * (1 - smooth(0.7, KITE.rests, foe.t)), dt);
      heldBack(foe, dt);
      if (foe.t >= foe.rests) moodOf(foe, "chase");
      return;
    }
    case "flinch":
    case "stagger":
      hover(w, foe, highAt(w, foe) - (foe.mood === "stagger" ? 0.5 : 0.1), dt);
      heldBack(foe, dt);
      if (foe.t >= kite.tune[foe.mood]) moodOf(foe, "chase");
      return;
    case "held":
  }
}

/** Whether its knot is alight: in its attack and after it, whenever it is brought down, and always once it is free. */
export function isOpen({ own, mood, t }: Kite): boolean {
  return own.cut || own.down !== null || mood === "stagger" || (mood === "windup" && t >= KITE.opens) || mood === "lunge" || (mood === "rest" && t < KITE.bare);
}

export const kite: FoeKind = {
  tune: {
    ...PLAIN, tall: 1.5, radius: 0.45, weakRadius: 0.2, faces: 1, health: 130, speed: KITE.speed.held, flies: true, rise: 1.1, near: KITE.to, ring: KITE.ring,
    windup: 0.9, lunge: KITE.swoop, lungeSpeed: 9, reach: KITE.meets, stops: 0, damage: 12, rest: KITE.rests, flinch: 0.26, stagger: 0.8, kick: 1.2,
  },
  shapes,
  says: "No child holds this string — follow it down and shoot the peg, or catch its knot mid-swoop.",
  starts(w, foe: Kite, given) {
    const { peg, string = KITE.string } = given as { peg?: Spot; string?: number };
    foe.own = {
      peg: peg ? { ...peg } : { x: foe.x, y: floorAt(w, foe), z: foe.z }, string, cut: false, holds: KITE.peg.holds, down: null, lies: 0, lands: { ...foe.home }, fell: { ...foe.home },
      circled: 0, tried: false, stopped: 0, bank: 0, strains: false, crosses: false, aim: null, swoop: null,
    };
  },
  think,
  takes(w, foe: Kite, { points, weak, by, pieces }) {
    const { own } = foe;
    if (pieces?.peg && !own.cut) {
      own.holds -= pieces.peg;
      if (own.holds <= 0) cut(w, foe);
      else says(w, "loosens", { ...own.peg, y: own.peg.y + KITE.peg.up });
    }
    if (weak && own.down === null && ((foe.mood === "windup" && foe.t >= KITE.opens) || foe.mood === "lunge")) {
      says(w, "torn", knotOf(foe, stanceNow(foe, w)));
      drops(w, foe, KITE.lies.torn);
    }
    if (by !== "shot") return points;
    return points * (own.down !== null ? KITE.lying : isOpen(foe) ? 1 : KITE.paper);
  },
  volumes(foe: Kite, w): Volume[] {
    const stance = stanceNow(foe, w);
    const at = (x: number, y: number): Spot => spotOf(foe, [x, y, 0], stance);
    const balls: Volume[] = [{ ...at(0, 0.75), r: 0.32 }, { ...at(0.4, 0.76), r: 0.2 }, { ...at(-0.4, 0.76), r: 0.2 }, { ...at(0, 1.18), r: 0.2 }, { ...at(0, 0.34), r: 0.2 }];
    if (isOpen(foe)) {
      const knot = knotOf(foe, stance);
      // Its face has to be turned to him, or paper and sticks are before it.
      const [nx, ny, nz] = [0, 1, 2].map((i) => placed([KNOT[0], KNOT[1], KNOT[2] + 1], stance)[i]! - placed(KNOT, stance)[i]!) as [number, number, number];
      const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
      const [dx, dy, dz] = [w.hero.x - knot.x, w.hero.y + 1.6 - knot.y, w.hero.z - knot.z];
      if ((nz * sin + nx * cos) * dx + ny * dy + (nz * cos - nx * sin) * dz > 0) balls.push({ ...knot, r: foe.own.down !== null ? 0.24 : kite.tune.weakRadius, weak: true });
    }
    const { peg } = foe.own;
    if (!foe.own.cut) balls.push({ x: peg.x, y: peg.y + KITE.peg.up, z: peg.z, r: KITE.peg.r, piece: "peg" });
    return balls;
  },
  danger: (foe: Kite) => (foe.mood === "windup" ? kite.tune.windup - foe.t + KITE.hits / paceOf(foe) : foe.mood === "lunge" && foe.t < KITE.hits / paceOf(foe) + 0.06 ? Math.max(0, KITE.hits / paceOf(foe) - foe.t) : null),
  doing(foe: Kite) {
    const { mood, t, own } = foe;
    if (own.down !== null) return own.down < KITE.falls ? { act: "tumble", t: own.down } : own.down < KITE.falls + own.lies ? { act: "lie", t: own.down - KITE.falls } : { act: "mend", t: own.down - KITE.falls - own.lies };
    switch (mood) {
      case "chase": return { act: own.cut ? "drift" : !own.strains && isMoving(foe) ? "glide" : "idle", t: null };
      case "lunge": return { act: "swoop", t: t * paceOf(foe) };
      case "held": return { act: "idle", t: null };
      default: return { act: mood, t };
    }
  },
};
export function stanceNow(foe: Kite, w: World): Stance {
  const { act, t } = kite.doing(foe, w);
  return stanceOf(act, t ?? 0, foe.own.bank);
}
