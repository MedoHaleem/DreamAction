import { castRay, facing } from "../ground";
import { deal } from "../blows";
import { gapTo, go, isMoving, mayAttack, nearerThan, wayTo } from "../minds";
import {
  ahead, aimAt, blow, chance, clamp, type Foe, type FoeKind, flatGap, headingTo, hurt, leadOn, moodOf, PLAIN, roomTo, sees, smooth, tell, throwBolt, turnTo, type World,
} from "../world";
import { shapes } from "./tin_hussar-shapes";

/**
 * The Tin Hussar is a drummer-soldier of painted lead. He marches on the beat, all of them on the same one, and carries his
 * drum before him: what comes from the front costs him half and does not stop him. From afar he fires the cork of his
 * musket, which bounces once off walls and floors. From near he charges with his bayonet down a lane, past whoever stood in
 * it, and has then run down: he bows with his back turned, and the big key in it winds him up again. Whoever hits the key
 * then lets the spring go: he whirls through every nightmare near him, and stands dazed.
 *
 * What an arrival may say in `own`:
 * - `frozen: true`: he stands there as a toy on display, from the first moment, without rising. He can be shot at, and he
 *   wakes when somebody comes near, when he is hit, or when a shot is fired within earshot.
 * - `wakes`: metres from which he notices somebody while he is frozen; 6.5 when left out.
 * - `only: "cork"` or `"charge"`: he keeps to that one attack.
 */

/** In metres, seconds, points and radians: his rules, his movements and his effects agree on these. */
export const HUSSAR = {
  /** Every nightmare toy marches to the same clock: a step on each beat, so many metres long. */
  beat: 0.25, step: 0.95,
  /** Radians a second: slow enough that whoever stands close can walk round him. */
  turns: 2.7,
  wakes: { near: 6.5, hears: 11, lasts: 0.95, late: 0.5 },
  cork: {
    warn: 0.85, aims: 0.72, near: 4.2, far: 15, speed: 13, r: 0.17, damage: 10, push: 3, lasts: 3, shot: 0.3, rest: 1.5,
    /** The muzzle, in his own metres. */
    from: { ahead: 1.11, left: -0.14, up: 1.33 },
    /** After its one bounce: how much speed is left, how fast it falls, and how long it lasts. */
    keeps: 0.72, weight: 7, then: 1.5,
  },
  charge: {
    warn: 0.72, aims: 0.7, near: 7.5, speed: 10.8, past: 2, least: 4, most: 8.5, damage: 12, push: 6,
    /** Half of the lane, how far his point is ahead of him, and what he still runs after he has met somebody. */
    wide: 0.7, reach: 1.45, on: 0.5,
  },
  skid: 0.35, wind: 1.8,
  whirl: { lasts: 1.3, daze: 1.1, reach: 1.95, others: 22, speed: 2.6, seeks: 5, turns: 15 },
  front: 0.5,
  /** Seconds after a stagger for which there is no other, and after a flinch. */
  firm: 1.6, steady: 0.8,
} as const;
export type Drill = "cork" | "charge";
export type Phase = "frozen" | "wakes" | "reload" | "skid" | "wind";

export interface TinHussar {
  phase: Phase;
  /** What he does next, and how often in a row he has done it. */
  next: Drill;
  row: number;
  only: Drill | null;
  /** Seconds he waits before he may, once he goes after somebody. */
  waits: number;
  /** While frozen: from how far he notices, the shots he has heard, and seconds until he wakes, or null. */
  near: number;
  heard: number;
  waking: number | null;
  /** Metres of this charge, and those already run. */
  runs: number;
  run: number;
  /** Where he looked as he began to turn, and where to. */
  from: number;
  to: number;
  /** His key was hit as it wound him: whom he has mown down since, and where to. */
  wild: boolean;
  mown: number[];
  way: number;
  firm: number;
  steady: number;
  /** What he was doing when a shot tried to stop him. */
  kept: { mood: Foe["mood"]; t: number; struck: boolean } | null;
}

type Hussar = Foe<TinHussar>;
export const isFrozen = ({ mood, own }: Hussar): boolean => mood === "rest" && own.phase === "frozen";
/** Whether his key winds him up, and can be let go. */
export const isWinding = ({ mood, own }: Hussar): boolean => mood === "rest" && own.phase === "wind";
/** How far his speed has got within a beat: he goes by jerks, as his spring lets go of him, and comes as far as if he did not. */
const jerk = (dream: number): number => 1 + 0.75 * Math.cos((dream / HUSSAR.beat) * Math.PI * 2);

const says = (w: World, foe: Foe, what: string): void => void w.events.push({ kind: "own", what: `hussar ${what}`, x: foe.x, y: foe.y + 1.2, z: foe.z });
function rests(foe: Hussar, phase: Phase, seconds: number): void {
  moodOf(foe, "rest");
  foe.own.phase = phase;
  foe.rests = seconds;
}
/** Turns no faster than his clockwork can, and only while a tooth of it moves. */
function turns(foe: Foe, to: number, dt: number, dream: number, fast: number = HUSSAR.turns): void {
  const most = fast * dt * jerk(dream);
  foe.heading += clamp(turnTo(foe.heading, to), -most, most);
}
/** Room for a charge as far as the banisher, for the whole width of his shoulders. */
function hasLane(w: World, foe: Foe, gap: number): boolean {
  const way = headingTo(foe, w.hero);
  return [-0.32, 0.32].every((side) => {
    const from = { x: foe.x + Math.cos(way) * side, y: foe.y + 0.5, z: foe.z - Math.sin(way) * side };
    return roomTo(w, from, [Math.sin(way), 0, Math.cos(way)], gap) >= gap - 0.4;
  });
}
function chooses(w: World, own: TinHussar): void {
  const was = own.next;
  if (own.only) own.next = own.only;
  else if (own.row >= 2) own.next = was === "cork" ? "charge" : "cork";
  else own.next = chance(w) < 0.55 ? "charge" : "cork";
  own.row = own.next === was ? own.row + 1 : 1;
  own.waits = 0.3 + chance(w) * 0.5;
}

/** Metres of a charge at somebody who is so far away. */
export const runsOf = (gap: number): number => clamp(gap + HUSSAR.charge.past, HUSSAR.charge.least, HUSSAR.charge.most);

/** The cork in the air is nobody's in particular: whichever hussar thinks first sees to it that it bounces, once. */
function bounces(w: World, dt: number): void {
  const { keeps, weight, then } = HUSSAR.cork;
  for (const bolt of w.bolts) {
    if (bolt.kind !== "cork") continue;
    const fast = Math.hypot(bolt.vx, bolt.vy, bolt.vz);
    // A little further than it flies in this step, or the engine would end it at the wall.
    const way = [bolt.vx / fast, bolt.vy / fast, bolt.vz / fast] as const;
    const { far, what } = castRay(w, [bolt.x, bolt.y, bolt.z], way, fast * dt * 1.6 + bolt.r);
    if (!what) continue;
    const at = Math.max(0, far - bolt.r * 0.6);
    const [x, y, z] = [bolt.x + way[0] * at, bolt.y + way[1] * at, bolt.z + way[2] * at];
    const out = facing(w, what, [bolt.x + way[0] * far, bolt.y + way[1] * far, bolt.z + way[2] * far], way);
    const into = 2 * (bolt.vx * out[0] + bolt.vy * out[1] + bolt.vz * out[2]);
    Object.assign(bolt, {
      kind: "cork-back", x, y, z, vx: (bolt.vx - into * out[0]) * keeps, vy: (bolt.vy - into * out[1]) * keeps + 1.6, vz: (bolt.vz - into * out[2]) * keeps,
      weight, lasts: bolt.t + then,
    });
    w.events.push({ kind: "own", what: "hussar bounce", x, y, z });
  }
}
function fires(w: World, foe: Hussar): void {
  const { cork } = HUSSAR;
  const from = ahead(foe, cork.from.ahead, cork.from.left, cork.from.up);
  const goal = leadOn(w, gapTo(w, foe) / cork.speed, 0.35);
  // Where his barrel points, and not further to the side than it can: he no longer turns.
  const way = foe.heading + clamp(turnTo(foe.heading, headingTo(from, goal)), -0.16, 0.16);
  const far = Math.max(2, flatGap(from, goal));
  const at = { x: from.x + Math.sin(way) * far, y: w.hero.y + 0.85, z: from.z + Math.cos(way) * far };
  throwBolt(w, foe, from, aimAt(from, at, cork.speed), { kind: "cork", damage: cork.damage, r: cork.r, push: cork.push, lasts: cork.lasts });
}

function charges(w: World, foe: Hussar, dt: number): void {
  const { charge } = HUSSAR;
  const { own } = foe;
  const { hero } = w;
  go(foe, foe.heading, 1, 0, charge.speed);
  own.run += charge.speed * dt;
  if (!foe.struck && Math.abs(hero.y - foe.y) < 1.4) {
    const [dx, dz] = [hero.x - foe.x, hero.z - foe.z];
    const [forth, aside] = [dx * Math.sin(foe.heading) + dz * Math.cos(foe.heading), dx * Math.cos(foe.heading) - dz * Math.sin(foe.heading)];
    if (forth > -0.3 && forth < charge.reach && Math.abs(aside) < charge.wide && hurt(w, charge.damage, foe, charge.push)) {
      foe.struck = true;
      own.runs = Math.min(own.runs, own.run + charge.on);
      blow(w, foe, ahead(foe, 1.2, 0, 1));
    }
  }
  // A wall or an edge holds him as well.
  const held = foe.t > 0.12 && foe.pace.ahead < charge.speed * 0.35;
  if (own.run < own.runs && !held) return;
  if (held) says(w, foe, "bumps");
  own.from = foe.heading;
  // His spring has run down, and swings him round until his back is turned to whoever he was after.
  const away = headingTo(hero, foe);
  own.to = foe.heading + (Math.abs(turnTo(foe.heading, away)) < 0.9 ? 0 : turnTo(foe.heading, away));
  rests(foe, "skid", HUSSAR.skid);
}

/** He whirls through whoever of the others stands near, and leaves the banisher alone. */
function whirls(w: World, foe: Hussar, dt: number): void {
  const { whirl } = HUSSAR;
  const { own } = foe;
  const share = 1 - smooth(whirl.lasts - 0.45, whirl.lasts, foe.t);
  foe.heading += whirl.turns * share * dt;
  if (foe.t < 0.1) return;
  go(foe, own.way, 1, 0, whirl.speed * share);
  for (const other of [...w.foes]) {
    if (other === foe || own.mown.includes(other.id) || other.mood === "rise" || other.mood === "held" || flatGap(foe, other) > whirl.reach || Math.abs(other.y - foe.y) > 1.6) continue;
    own.mown.push(other.id);
    const way = headingTo(foe, other);
    w.events.push({ kind: "own", what: "hussar mows", x: other.x, y: other.y + 1, z: other.z });
    deal(w, other, "trap", { points: whirl.others, way: [Math.sin(way), 0, Math.cos(way)], push: 1, bypasses: true });
  }
}
/** Towards the nearest of the others, if there is one near; or away from whoever hit him. */
function whirlsTo(w: World, foe: Foe): number {
  const other = w.foes.filter((one) => one !== foe && one.mood !== "rise" && flatGap(one, foe) < HUSSAR.whirl.seeks).sort((a, b) => flatGap(a, foe) - flatGap(b, foe))[0];
  return other ? headingTo(foe, other) : headingTo(w.hero, foe) + (chance(w) - 0.5);
}

export const tin_hussar: FoeKind = {
  says: "Its lead drum blunts frontal fire — wait for its bayonet charge to wind down, then shoot its back key.",
  tune: {
    ...PLAIN, radius: 0.4, weakRadius: 0.33, faces: -1, health: 130, speed: 3.8, tall: 1.95, rise: 1.5,
    near: HUSSAR.charge.near, ring: 6, windup: HUSSAR.charge.warn, lunge: HUSSAR.charge.most / HUSSAR.charge.speed, lungeSpeed: HUSSAR.charge.speed, reach: HUSSAR.charge.reach, damage: HUSSAR.charge.damage,
    rest: HUSSAR.cork.rest, flinch: 0.24, stagger: 0.85, kick: 1.1, stops: 0,
  },
  shapes,
  starts(w, foe: Hussar, own) {
    const only = own.only === "cork" || own.only === "charge" ? own.only : null;
    foe.own = {
      phase: "frozen", next: only ?? (chance(w) < 0.5 ? "cork" : "charge"), row: 1, only, waits: 0.3, near: typeof own.wakes === "number" ? own.wakes : HUSSAR.wakes.near, heard: w.fired, waking: null,
      runs: 0, run: 0, from: 0, to: 0, wild: false, mown: [], way: 0, firm: 0, steady: 0, kept: null,
    };
    if (own.frozen) rests(foe, "frozen", Infinity);
  },
  danger(foe: Hussar) {
    const { mood, t, own } = foe;
    // The cork is a danger of its own once it flies.
    if (mood === "windup") return own.next === "cork" ? HUSSAR.cork.warn + 0.3 - t : HUSSAR.charge.warn + 0.1 - t;
    return mood === "lunge" && own.next === "charge" && !foe.struck ? 0 : null;
  },
  takes(w, foe: Hussar, { weak, points, by, bypasses }, way) {
    const { own } = foe;
    const drum = !weak && by === "shot" && !bypasses && way[0] * Math.sin(foe.heading) + way[2] * Math.cos(foe.heading) < -0.2 && !(foe.mood === "stagger" && own.wild);
    const counts = drum ? points * HUSSAR.front : points;
    if (drum) says(w, foe, "drum");
    if (counts * (foe.guard ?? 1) >= foe.health) return counts;
    const keeps = (): void => void (own.kept ??= { mood: foe.mood, t: foe.t, struck: foe.struck });
    if (isFrozen(foe)) {
      own.waking ??= 0;
      keeps();
    } else if (weak && isWinding(foe)) {
      own.wild = true;
      own.mown = [];
      own.way = whirlsTo(w, foe);
      says(w, foe, "wild");
    } else if (drum || foe.mood === "rest" || foe.mood === "stagger" || own.firm > 0 || (!weak && own.steady > 0)) keeps();
    return counts;
  },
  think(w, foe: Hussar, dt) {
    const { own } = foe;
    const { hero, dream } = w;
    const { tune } = tin_hussar;
    const gap = gapTo(w, foe);
    const to = headingTo(foe, hero);
    [foe.vx, foe.vz] = [0, 0];
    bounces(w, dt);
    // The step that has gone by since counts, or quick shots at his drum would hold him still.
    if (own.kept) Object.assign(foe, own.kept, { t: own.kept.t + dt });
    own.kept = null;
    [own.firm, own.steady] = [Math.max(0, own.firm - dt), Math.max(0, own.steady - dt)];
    switch (foe.mood) {
      case "rise":
        if (foe.t >= tune.rise) moodOf(foe, "chase");
        break;
      case "chase": {
        const way = wayTo(w, foe);
        turns(foe, way, dt, dream);
        const free = mayAttack(w, foe);
        const off = Math.abs(turnTo(foe.heading, to));
        if (free && foe.t > own.waits && off < 0.35 && sees(w, foe, hero)) {
          const { cork, charge } = HUSSAR;
          const level = Math.abs(hero.y - foe.y) < 1.2;
          const [may, shoots] = [own.only !== "cork" && level && gap < charge.near && hasLane(w, foe, gap), own.only !== "charge" && gap > cork.near && gap < cork.far];
          // What he has in mind; the other when that does not come about.
          const now: Drill | null = own.next === "charge" ? (may ? "charge" : shoots && foe.t > 2.2 ? "cork" : null) : shoots ? "cork" : may ? "charge" : null;
          if (now) {
            own.next = now;
            moodOf(foe, "windup");
            tell(w, "windup", foe);
            break;
          }
        }
        // While others are at him, he stands in line and marks time.
        const waits = !free || nearerThan(w, foe) >= 2;
        const near = waits ? tune.ring : own.next === "cork" ? cork(gap) : 2;
        if (gap < near && foe.lost === 0 && Math.abs(turnTo(way, to)) < 0.3) break;
        // From the first step on, his feet are on the beat of all the others.
        if (!isMoving(foe)) foe.way = (dream / HUSSAR.beat) * HUSSAR.step;
        if (Math.abs(turnTo(foe.heading, way)) < 0.9) go(foe, foe.heading, 1, 0, tune.speed * jerk(dream));
        break;
      }
      case "windup": {
        const { warn, aims } = HUSSAR[own.next];
        if (foe.t < warn * aims) turns(foe, to, dt, dream, 3.4);
        if (foe.t < warn) break;
        [own.run, own.runs] = [0, runsOf(gap)];
        moodOf(foe, "lunge");
        tell(w, "lunge", foe);
        if (own.next === "cork") fires(w, foe);
        break;
      }
      case "lunge":
        if (own.next === "charge") charges(w, foe, dt);
        else if (foe.t >= HUSSAR.cork.shot) rests(foe, "reload", HUSSAR.cork.rest);
        break;
      case "rest":
        if (own.phase === "frozen") {
          const { near, hears, late } = { ...HUSSAR.wakes, near: own.near };
          if (own.waking === null && Math.abs(hero.y - foe.y) < 3 && (gap < near || (w.fired > own.heard && gap < hears))) own.waking = chance(w) * late;
          own.heard = w.fired;
          if (own.waking === null || (own.waking -= dt) > 0) break;
          rests(foe, "wakes", HUSSAR.wakes.lasts);
          says(w, foe, "wakes");
          break;
        }
        if (own.phase === "skid") {
          foe.heading = own.from + (own.to - own.from) * smooth(0.04, HUSSAR.skid, foe.t);
          go(foe, own.from, 1, 0, HUSSAR.charge.speed * Math.max(0, 1 - foe.t / 0.28) ** 2 * 0.8);
        } else if (own.phase === "wakes" || own.phase === "reload") turns(foe, to, dt, dream, 1.4);
        if (foe.t < foe.rests) break;
        if (own.phase === "skid") {
          rests(foe, "wind", HUSSAR.wind);
          says(w, foe, "winds");
          break;
        }
        chooses(w, own);
        moodOf(foe, "chase");
        break;
      case "flinch":
        own.steady = HUSSAR.steady;
        if (foe.t >= tune.flinch) moodOf(foe, "chase");
        break;
      case "stagger":
        if (own.wild) {
          if (foe.t < HUSSAR.whirl.lasts) whirls(w, foe, dt);
          if (foe.t < HUSSAR.whirl.lasts + HUSSAR.whirl.daze) break;
          own.wild = false;
        } else if (foe.t < tune.stagger) break;
        own.firm = HUSSAR.firm;
        chooses(w, own);
        moodOf(foe, "chase");
        break;
      case "held":
    }
  },
  doing(foe: Hussar) {
    const { mood, t, own } = foe;
    switch (mood) {
      case "held": return { act: "idle", t: null };
      case "chase": return { act: isMoving(foe) ? "walk" : "marks", t: null };
      case "windup": return { act: own.next === "cork" ? "aim" : "windup", t };
      case "lunge": return own.next === "cork" ? { act: "shoot", t } : { act: "charge", t: null };
      case "rest": return own.phase === "frozen" ? { act: "frozen", t: null } : { act: own.phase, t };
      case "stagger":
        if (!own.wild) return { act: "stagger", t };
        return t < HUSSAR.whirl.lasts ? { act: "whirl", t } : { act: "daze", t: t - HUSSAR.whirl.lasts };
      default: return { act: mood, t };
    }
  },
};
/** With a cork in mind he comes no nearer than this. */
const cork = (gap: number): number => (gap < HUSSAR.cork.far ? 7 : 0);
