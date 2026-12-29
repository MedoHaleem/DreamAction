import { fell } from "../blows";
import { carry, footing } from "../ground";
import { face, hover, isMoving, mayAttack, wayTo } from "../minds";
import { ahead, clamp, type Foe, type FoeKind, flatGap, headingTo, layZone, moodOf, near, PLAIN, passes, roomTo, sees, smooth, type Spot, tell, turnTo, type Volume, type World } from "../world";
import { shapes } from "./lustre-shapes";
import { rupture } from "./night-terror";

/**
 * The Lustre: a chandelier that goes on its own chain like a spider. It hangs above him and comes after him slowly and evenly.
 * Its light gathers on the floor and follows him; then it stops, three times in a row, and each time a crystal falls where it
 * stopped: whoever keeps moving is never hit. The big amber crystal below it is its answer: five hits there, or one good blast, and it
 * comes down, strikes whatever other nightmare stands below, lies on its back with everything open, and climbs up again.
 * Up there its brass feels little of any shot, and its last blow always brings it down first.
 *
 * A level may say in `own`:
 *   `high: 2.35`              metres from his floor to the tips of its arms; its amber hangs 0.4 above that. A ceiling lowers it by itself.
 *   `waits: 4.5`              it is a lamp like any other, at the `y` where it arrives, until he comes so near or shoots at it; then
 *                             it puts its feet down and climbs. Set `foe.own.waits = 0` to wake it.
 *   `stays: { x, z, r }`      it never leaves this circle. Its light and its crystals reach `LUSTRE.reach` further.
 *   `cuts: { x, y, z }`       a place that it goes for instead of him: it hangs over it, lays its light on it and lets one crystal
 *                             fall. As that strikes, `lustre-cuts` happens there and `cuts` is null again: the level cuts its rope
 *                             and says the next. Shot down before the crystal has let go, it has cut nothing, and tries again.
 * A `y` in its arrival is where its tips hang; without one it lets itself down out of the dark. Give it three metres of room between
 * walls. Where no floor lies below, shooting it down is its end.
 */
export const LUSTRE = {
  /** How high the tips of its arms hang above his floor, how much it sways, and how much lower it hangs while it rests. */
  high: 2.35, sways: 0.07, sinks: 0.4,
  /** It hangs not quite above him, so that he can see and hit it; under a low ceiling a little further off. */
  ring: { high: 1.6, low: 2.5 },
  /** How far from the place below it a crystal can still fall, and from how near it begins. */
  reach: 6, from: 5.6,
  /** Seconds it hangs there before its first attack, and before the others. */
  shows: { first: 0.7, later: 0.9 },
  /** Metres a second over the ground: slow when it is near him, and faster while it has yet to come. */
  speed: { near: 2, far: 3.4 },
  /** Metres a second at which its light goes over the floor: it keeps up with whoever runs. */
  light: 7,
  /** Seconds in the volley at which its light stops and a crystal is due; how long that takes, and how long before it lets go. */
  stops: [0.02, 0.62, 1.22], warns: 0.95, lets: 0.4,
  /** Half the width of the place that a crystal strikes. */
  strikes: 1.15,
  /** Seconds until a crystal has grown again. */
  grows: 2.2,
  /** Points in its amber that bring it down, and the share of a shot that it feels up there. */
  holds: 90, aloft: 0.35,
  /** Seconds it lies there, turns over, climbs at most, and wakes. */
  lies: 3, rights: 0.75, climbs: 1.7, wakes: 1.3,
  /** Metres a second faster it falls each second. */
  weight: 17,
  /** What it does to other nightmares below it. */
  crushes: { r: 1.2, points: 34, push: 5 },
  /** Deeper than this there is no floor for it. */
  deep: 9,
} as const;

/** In its own metres: the middle of its hub, about which it turns over; the middle of its amber; its highest point; how far out its arms end, and the heading of each. */
export const HUB = 1.1;
export const GEM = 0.37;
const TOP = 1.8;
export const TIPS = 1.36;
export const ARMS: readonly number[] = [0, 1, 2, 3, 4, 5].map((i) => ((30 + 60 * i) * Math.PI) / 180);

/** How it is held: its hub moved up, and turned over forwards. The model and whatever shoots at it take it from here. */
export interface Hold {
  up: number;
  tip: number;
}
/** On its back: it leans on the crown and on two of its elbows. */
const BACK: Hold = { up: -0.5, tip: -2.75 };
export function holdOf(act: string, t: number): Hold {
  switch (act) {
    case "stagger": {
      // Jerked loose, it hangs askew for a blink, and its own weight turns it over.
      const k = smooth(0.06, 0.52, t);
      return { up: BACK.up * k + 0.1 * Math.sin(Math.min(1, t / 0.12) * Math.PI), tip: BACK.tip * k + 0.18 * Math.sin(Math.min(1, t / 0.16) * Math.PI) };
    }
    case "lie": {
      const hops = Math.abs(Math.sin(t * 9.5)) * Math.exp(-t * 6) * 0.2;
      return { up: BACK.up + hops, tip: BACK.tip + 0.09 * Math.sin(t * 3.4) * Math.exp(-t * 0.35) - 0.2 * Math.exp(-t * 7) * Math.sin(t * 16) };
    }
    case "right": {
      // Twice it swings to and fro, and over it goes.
      const swung = 0.24 * Math.sin((clamp(t / 0.3, 0, 1)) * Math.PI);
      const k = smooth(0.22, 0.6, t);
      return { up: BACK.up * (1 - k) + 0.32 * Math.sin(k * Math.PI) - 0.13 * Math.sin(clamp((t - 0.56) / 0.19, 0, 1) * Math.PI), tip: BACK.tip * (1 - k) - swung };
    }
    case "death": return BACK;
    default: return { up: 0, tip: 0 };
  }
}
/** A point on its axis, `y` in its own metres, wherever that is now. */
export function onAxis(foe: Spot & { heading: number }, { up, tip }: Hold, y: number): Spot {
  return ahead(foe, (y - HUB) * Math.sin(tip), 0, HUB + up + (y - HUB) * Math.cos(tip));
}

/** What it goes through as it comes down, and as it climbs. */
type Phase = "falls" | "lies" | "rights" | "climbs" | "wakes";
const ACT: Readonly<Record<Phase, string>> = { falls: "stagger", lies: "lie", rights: "right", climbs: "climb", wakes: "wake" };

export interface LustreOwn {
  high: number;
  waits: number | null;
  stays: { x: number; z: number; r: number } | null;
  cuts: Spot | null;
  down: { phase: Phase; t: number } | null;
  /** Points that its amber has taken since it last came down, seconds since the last of them, and whether it is about to come down. */
  cracks: number;
  jolt: number;
  loose: boolean;
  /** It has had its last blow, and will not get up from the floor. */
  ends: boolean;
  /** Where its light lies on the floor, or null over nothing; and how much of it is gathered there. */
  light: Spot | null;
  gathers: number;
  /** Which arm let go of the crystal for which place, for the picture; and seconds since each arm has lost its own. */
  falls: { zone: number; arm: number; cuts: boolean }[];
  bare: number[];
  /** No ring on the floor announces what comes from above. */
  hangs: true;
}
type Lustre = Foe<LustreOwn>;

const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;

const says = (w: World, what: string, { x, y, z }: Spot): void => void w.events.push({ kind: "own", what: `lustre-${what}`, x, y, z });
const isDown = ({ own: { down } }: Lustre): boolean => down !== null && down.phase !== "climbs" && down.phase !== "wakes";
/** Whom, or what, it is after. */
const markOf = (w: World, { own }: Lustre): Spot => own.cuts ?? w.hero;

/** The floor that it keeps its height above: his, or a higher one that it goes over. */
const overOf = (w: World, foe: Lustre): number => Math.max(markOf(w, foe).y, footing(w, foe, 0.2)?.y ?? -Infinity);
/** How high its tips can hang here: under a ceiling, lower. */
function highAt(w: World, foe: Lustre): number {
  const wish = foe.own.high + LUSTRE.sways * Math.sin(w.dream * 1.3 + foe.id);
  const free = 0.9 + roomTo(w, { x: foe.x, y: overOf(w, foe) + 0.9, z: foe.z }, [0, 1, 0], wish + TOP);
  return Math.max(0.35, Math.min(wish, free - TOP));
}

// ---------- Its light and its crystals ----------

/** Leads its light over the floor, as fast as it can and as far as it reaches. */
function shines(w: World, foe: Lustre, to: Spot, dt: number): void {
  const { own } = foe;
  const far = flatGap(foe, to);
  const k = Math.min(1, LUSTRE.reach / (far || 1));
  const goal = { x: foe.x + (to.x - foe.x) * k, z: foe.z + (to.z - foe.z) * k };
  const from = own.light ?? { ...goal, y: to.y };
  const [dx, dz] = [goal.x - from.x, goal.z - from.z];
  const step = Math.min(1, (LUSTRE.light * dt) / (Math.hypot(dx, dz) || 1));
  const at = { x: from.x + dx * step, y: to.y, z: from.z + dz * step };
  const on = footing(w, { ...at, y: to.y + 0.3 }, 0.5);
  own.light = on && on.y > to.y - 4 ? { ...at, y: on.y } : null;
}
/** Below itself, where it only gives light. */
const below = (w: World, foe: Lustre): Spot => ({ x: foe.x, y: footing(w, foe, 0.2)?.y ?? foe.y - LUSTRE.deep, z: foe.z });

/** Its light has stopped: there the next crystal falls, from the arm that reaches best. */
function lets(w: World, foe: Lustre): void {
  const { own } = foe;
  if (!own.light) return;
  const { light } = own;
  const gap = (i: number): number => {
    const tip = ahead({ ...foe, heading: foe.heading + ARMS[i]! }, TIPS);
    return Math.hypot(tip.x - light.x, tip.z - light.z) + (own.bare[i]! < LUSTRE.grows ? 9 : 0);
  };
  const arm = ARMS.reduce((best, _, i) => (gap(i) < gap(best) ? i : best), 0);
  const zone = layZone(w, foe, light, { kind: "lustre-fall", r: LUSTRE.strikes, warn: LUSTRE.warns, lasts: 0.1, damage: lustre.tune.damage, push: 1.5 });
  own.falls.push({ zone: zone.id, arm, cuts: own.cuts !== null });
}
/** What still hangs on its arms does not fall when it does. */
function keepsBack(w: World, foe: Lustre): void {
  const { own } = foe;
  const hangs = (id: number): boolean => own.falls.some(({ zone }) => zone === id);
  w.zones = w.zones.filter((zone) => !hangs(zone.id) || zone.t >= zone.warn - LUSTRE.lets);
  own.falls = own.falls.filter(({ zone }) => w.zones.some(({ id }) => id === zone));
}
function minds(w: World, foe: Lustre, dt: number): void {
  const { own } = foe;
  own.jolt += dt;
  own.bare = own.bare.map((t) => t + dt);
  own.falls = own.falls.filter(({ zone: id, arm, cuts }) => {
    const zone = w.zones.find((one) => one.id === id);
    if (!zone) return false;
    if (passes(zone.t, dt, zone.warn - LUSTRE.lets)) {
      own.bare[arm] = 0;
      says(w, "lets", ahead({ ...foe, heading: foe.heading + ARMS[arm]! }, TIPS, 0, 0.8));
    }
    if (zone.t < zone.warn - dt * 0.5) return true;
    if (cuts) {
      says(w, "cuts", zone);
      own.cuts = null;
    }
    return false;
  });
}

// ---------- How it goes ----------

/** Slowly and evenly along above him, a little before his eyes, never into another of its kind. */
function creeps(w: World, foe: Lustre, dt: number, share = 1): void {
  const { own } = foe;
  const { hero } = w;
  const mark = markOf(w, foe);
  const height = highAt(w, foe);
  const speed = lerp(LUSTRE.speed.near, LUSTRE.speed.far, smooth(3.5, 6.5, flatGap(foe, mark)));
  const seen = own.cuts !== null || sees(w, foe, hero);
  let goal: { x: number; z: number };
  if (seen) {
    foe.lost = 0;
    const ring = own.cuts ? 0.35 : height > 1.7 ? LUSTRE.ring.high : LUSTRE.ring.low;
    const from = headingTo(mark, foe);
    const beside = turnTo(from, hero.yaw);
    const to = own.cuts || Math.abs(beside) < 0.7 ? from : from + Math.sign(beside) * 0.45;
    goal = { x: mark.x + Math.sin(to) * ring, z: mark.z + Math.cos(to) * ring };
  } else {
    const way = wayTo(w, foe);
    goal = { x: foe.x + Math.sin(way) * 3, z: foe.z + Math.cos(way) * 3 };
  }
  if (own.stays) {
    const { x, z, r } = own.stays;
    const far = Math.hypot(goal.x - x, goal.z - z);
    if (far > r) goal = { x: x + ((goal.x - x) / far) * r, z: z + ((goal.z - z) / far) * r };
  }
  let [vx, vz] = [(goal.x - foe.x) * 1.6, (goal.z - foe.z) * 1.6];
  for (const other of w.foes) {
    if (other === foe || other.who !== "lustre" || Math.abs(other.y - foe.y) > 2) continue;
    const apart = flatGap(foe, other);
    const push = apart > 3.2 ? 0 : (3.2 - apart) * 2.4;
    const way = apart > 0.01 ? headingTo(other, foe) : foe.id;
    [vx, vz] = [vx + Math.sin(way) * push, vz + Math.cos(way) * push];
  }
  const fast = Math.hypot(vx, vz);
  const k = fast > speed ? speed / fast : 1;
  [foe.vx, foe.vz] = [near(foe.vx, vx * k * share, 0.16, dt), near(foe.vz, vz * k * share, 0.16, dt)];
  face(foe, headingTo(foe, mark), dt, 0.035);
  hover(w, foe, height - (foe.mood === "rest" ? LUSTRE.sinks * smooth(0, 0.4, foe.t) * (1 - smooth(foe.rests - 0.4, foe.rests, foe.t)) : 0), dt, overOf(w, foe));
  if (own.stays || own.cuts) foe.lost = 0;
}

function comesDown(w: World, foe: Lustre): void {
  const { own } = foe;
  own.waits = null;
  [own.loose, own.cracks, own.down] = [false, 0, { phase: "falls", t: 0 }];
  [foe.vx, foe.vz] = [foe.vx * 0.5, foe.vz * 0.5];
  foe.vy = Math.min(0, foe.vy);
  keepsBack(w, foe);
  own.gathers = 0;
  says(w, "snaps", ahead(foe, 0, 0, TOP));
}

/** From the moment it is shot loose until it hangs again, and as it wakes. */
function isBusy(w: World, foe: Lustre, dt: number): boolean {
  const { own } = foe;
  if (own.loose || (!isDown(foe) && (foe.mood === "stagger" || foe.mood === "flinch"))) comesDown(w, foe);
  const { down } = own;
  if (!down) return false;
  // Whatever else strikes it meanwhile, this goes on.
  const mood = down.phase === "climbs" || down.phase === "wakes" ? "chase" : "stagger";
  if (foe.mood !== mood) moodOf(foe, mood);
  foe.lost = 0;
  down.t += dt;
  const next = (phase: Phase): void => {
    own.down = { phase, t: 0 };
    moodOf(foe, phase === "climbs" ? "chase" : "stagger");
  };
  own.gathers = near(own.gathers, 0, 0.1, dt);
  shines(w, foe, below(w, foe), dt);
  switch (down.phase) {
    case "falls": {
      foe.vy -= LUSTRE.weight * dt;
      const on = footing(w, foe, 0.35);
      if (!on || on.y < foe.y - LUSTRE.deep) {
        // Nothing holds it, and nothing lies below.
        if (down.t > 0.45) fell(w, foe, true, "shot");
        break;
      }
      if (foe.y + foe.vy * dt > on.y) break;
      [foe.y, foe.vx, foe.vy, foe.vz, foe.on] = [on.y, 0, 0, 0, on.floor];
      const { r, points, push } = LUSTRE.crushes;
      rupture(w, foe, foe, r, points, push);
      says(w, "lands", foe);
      next("lies");
      if (own.ends) fell(w, foe, true, "shot");
      break;
    }
    case "lies": case "rights":
      [foe.vx, foe.vy, foe.vz] = [0, 0, 0];
      if (foe.on) carry(w, foe);
      if (down.t < (down.phase === "lies" ? LUSTRE.lies : LUSTRE.rights)) break;
      if (down.phase === "lies") next("rights");
      else {
        next("climbs");
        says(w, "climbs", ahead(foe, 0, 0, TOP));
      }
      break;
    case "wakes":
      [foe.vx, foe.vy, foe.vz] = [0, 0, 0];
      if (down.t >= LUSTRE.wakes) next("climbs");
      break;
    case "climbs": {
      foe.on = null;
      const left = overOf(w, foe) + highAt(w, foe) - foe.y;
      [foe.vx, foe.vz] = [near(foe.vx, 0, 0.1, dt), near(foe.vz, 0, 0.1, dt)];
      // Hand over hand: each pull brings it up by a piece.
      const pull = 0.55 + 0.45 * Math.sin(down.t * 12.6 - 1.2);
      foe.vy = near(foe.vy, clamp(left * 4, -2, 3.6 * pull * smooth(0.1, 0.3, down.t)), 0.04, dt);
      if (left > 0.12 && down.t < LUSTRE.climbs) break;
      own.down = null;
      moodOf(foe, "chase");
    }
  }
  return true;
}

export const lustre: FoeKind = {
  tune: {
    ...PLAIN, tall: 1.8, radius: 0.75, weakRadius: 0.2, faces: 0, health: 190, speed: LUSTRE.speed.near, flies: true, ranged: true, heavy: true, rise: 1.2,
    near: LUSTRE.from, ring: LUSTRE.ring.high, windup: 1.1, lunge: 1.45, lungeSpeed: 0, reach: LUSTRE.strikes, stops: 0, damage: 12, rest: 1.9, flinch: 0.3, stagger: 0.6, kick: 0.3,
  },
  shapes,
  starts(w, foe: Lustre, said) {
    const asked = said as Partial<Pick<LustreOwn, "high" | "stays" | "cuts">> & { waits?: number | true };
    const waits = asked.waits === true ? 4.5 : (asked.waits ?? null);
    foe.own = {
      ...said, high: asked.high ?? LUSTRE.high, waits, stays: asked.stays ?? null, cuts: asked.cuts ?? null, down: null, cracks: 0, jolt: 9, loose: false, ends: false,
      light: null, gathers: 0, falls: [], bare: ARMS.map(() => 9), hangs: true,
    } satisfies LustreOwn;
    foe.on = null;
    // Who was put on the floor comes from above; who was given a height is there.
    const floor = footing(w, foe, 0.3);
    if (waits === null && floor && foe.y - floor.y < 0.3) foe.y = floor.y + highAt(w, foe);
    foe.was = { x: foe.x, y: foe.y, z: foe.z };
  },
  think(w, foe: Lustre, dt) {
    const { tune } = lustre;
    const { own } = foe;
    minds(w, foe, dt);
    if (foe.mood === "rise") {
      [foe.vx, foe.vy, foe.vz] = [0, 0, 0];
      shines(w, foe, below(w, foe), dt);
      if (foe.t >= tune.rise) moodOf(foe, "chase");
      return;
    }
    if (isBusy(w, foe, dt)) return;
    if (own.waits !== null) {
      [foe.vx, foe.vy, foe.vz, foe.lost] = [0, 0, 0, 0];
      shines(w, foe, below(w, foe), dt);
      if (own.waits > 0 && !(flatGap(foe, w.hero) < own.waits && Math.abs(w.hero.y - foe.y) < 4 && sees(w, foe, w.hero))) return;
      own.waits = null;
      own.down = { phase: "wakes", t: 0 };
      tell(w, "rise", foe);
      return;
    }
    const mark = markOf(w, foe);
    switch (foe.mood) {
      case "chase": {
        creeps(w, foe, dt);
        shines(w, foe, below(w, foe), dt);
        own.gathers = near(own.gathers, 0, 0.12, dt);
        const { first, later } = LUSTRE.shows;
        const gap = flatGap(foe, mark);
        if (foe.t < (foe.struck ? later : first) || gap > (own.cuts ? 1 : LUSTRE.from) || Math.abs(overOf(w, foe) + highAt(w, foe) - foe.y) > 0.5 || !mayAttack(w, foe) || !(own.cuts || sees(w, foe, w.hero))) break;
        moodOf(foe, "windup");
        tell(w, "windup", foe);
        break;
      }
      case "windup":
        creeps(w, foe, dt, 0.6);
        shines(w, foe, mark, dt);
        own.gathers = smooth(0, 0.7, foe.t);
        if (foe.t < tune.windup) break;
        moodOf(foe, "lunge");
        tell(w, "lunge", foe);
        break;
      case "lunge":
        creeps(w, foe, dt, 0.5);
        // Behind a wall its light finds nobody.
        if (own.cuts || sees(w, foe, w.hero)) shines(w, foe, mark, dt);
        LUSTRE.stops.forEach((at, i) => {
          if (passes(foe.t, dt, at) && (i === 0 || !own.falls.some(({ cuts }) => cuts))) lets(w, foe);
        });
        if (foe.t < (own.falls.some(({ cuts }) => cuts) ? 0.5 : tune.lunge)) break;
        foe.rests = tune.rest;
        moodOf(foe, "rest");
        foe.struck = true;
        break;
      case "rest":
        creeps(w, foe, dt, 0.25);
        own.gathers = near(own.gathers, 0, 0.12, dt);
        shines(w, foe, below(w, foe), dt);
        if (foe.t < foe.rests) break;
        moodOf(foe, "chase");
        foe.struck = true;
    }
  },
  takes(w, foe: Lustre, { points, weak, by }) {
    const { own } = foe;
    if (own.waits !== null) own.waits = 0;
    if (weak) own.jolt = 0;
    if (isDown(foe) && own.down!.phase !== "falls") return points;
    const falling = own.down?.phase === "falls";
    if (by !== "shot") own.loose = !falling;
    else if (weak && !falling) {
      own.cracks += points;
      if (own.cracks >= LUSTRE.holds) own.loose = true;
      else says(w, "cracks", onAxis(foe, holdOf("idle", 0), GEM));
    }
    const felt = points * (by === "shot" ? LUSTRE.aloft : 1);
    if (felt < foe.health) return felt;
    // It does not end up there: it comes down first.
    own.ends = true;
    own.loose = !falling;
    return Math.max(0, foe.health - 1);
  },
  falls(w, foe: Lustre) {
    keepsBack(w, foe);
  },
  danger: ({ mood, t }) => (mood === "windup" ? lustre.tune.windup - t + LUSTRE.warns : null),
  volumes(foe: Lustre, w): readonly Volume[] {
    const { act, t } = lustre.doing(foe, w);
    const hold = holdOf(act, t ?? 0);
    const lies = Math.cos(hold.tip) < 0;
    const hub = onAxis(foe, hold, HUB);
    return [
      { ...onAxis(foe, hold, GEM), r: lies ? 0.23 : 0.21, weak: true },
      { ...hub, r: 0.32 },
      // Its elbows and knees, so that no shot goes between arms that it seemed to meet.
      ...ARMS.map((arm) => ({ ...ahead({ ...foe, heading: foe.heading + arm }, 0.7, 0, HUB + hold.up + (lies ? 0.15 : 0.6)), r: 0.17 })),
    ];
  },
  doing(foe: Lustre) {
    const { down, waits } = foe.own;
    if (foe.mood === "rise" && waits === null) return { act: "rise", t: foe.t };
    if (down) return { act: ACT[down.phase], t: down.t };
    if (waits !== null) return { act: "lamp", t: null };
    if (foe.mood === "windup" || foe.mood === "rest") return { act: foe.mood, t: foe.t };
    if (foe.mood === "lunge") return { act: "volley", t: foe.t };
    return { act: foe.mood !== "held" && isMoving(foe) ? "creep" : "idle", t: null };
  },
  says: "Keep moving out of its spotlight — shoot the hanging amber crystal to bring the chandelier crashing down.",
};
