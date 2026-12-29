import { castRay } from "../ground";
import { deal } from "../blows";
import { attackersOf, face, gapTo, go, isMoving, mayAttack, nearerThan, wayTo } from "../minds";
import { ahead, clamp, type Foe, type FoeKind, headingTo, hurt, moodOf, passes, PLAIN, sees, smooth, tell, turnTo, type Volume, type World } from "../world";
import { rupture } from "./night-terror";
import { bursts, clears, type Flying, follows, hasRoom, LUGGAGE, throwCase, tidies } from "./porter-cases";
import { shapes } from "./porter-shapes";
import { BADGE, carried, CASES, PORTER, stanceOf } from "./porter-stance";

/**
 * The Porter: a wall that walks. Bent forward behind the tower on his back he comes on slowly, and no shot goes through his
 * suitcases. He throws them one after the other, and each one thrown is one less to hide behind; near, he rams. With both arms
 * over his head the badge on his breast is bare: hit there, he drops the whole tower on himself and on whoever stands beside
 * him. Without luggage he guards nothing any more, and is quick. An arrival's `own` may say:
 * - `cases: 0..4`: how many he carries; 4 when left out. With 0 he comes bare and angry.
 * - `throws: false`: keeps them all and only rams. Under a ceiling lower than 3.1 m he does so by himself.
 * - `waits: 6`: stands there as if he were waiting for a train, until the banisher is so near or a shot meets him.
 * - `holds: true`: does not leave the place where he arrived by more than 2.5 m: he shuts a way, and throws from there.
 */

const { heave: HEAVE, toss: TOSS, leaves: LEAVES, bares: BARES, buried: BURIED } = PORTER;
/** `half`: half the width of the strip that he rams through. `tires` and `aims`: seconds between two rams, and between two throws. */
export const RAM = { damage: 14, push: 7, half: 0.62, tires: 0.9, aims: 2.4, long: PORTER.ram } as const;
const FALLS = { own: 8, points: 12, more: 10, r: 1.9, push: 6 } as const;
const [LOW, LEASH, BARE_SPEED, STEPS_BACK] = [0.5, 2.5, 4.4, 2.6];

type Does = "heave" | "ram";
type After = "rest" | "spent" | "crash" | "waits";
export interface Porter {
  cases: number;
  throws: boolean;
  waits: number;
  holds: boolean;
  does: Does;
  after: After;
  /** The topmost one is in his hands, or on the way there. */
  held: boolean;
  /** Hit where it breaks him, and has not answered yet; and seconds since then, or null. */
  toppled: boolean;
  down: number | null;
  /** Woken by a shot. */
  knocked: boolean;
  /** Seconds until he may throw, and until he may ram. */
  aims: number;
  tires: number;
  flies: Flying | null;
}
type Man = Foe<Porter>;

/** How far before him a ram reaches: as far as his tower does. */
export const reachOf = (cases: number): number => 1.1 + 0.16 * cases;
/** The strip of floor that a ram covers from where he stands. */
export const ramOf = (cases: number): number => porter.tune.lungeSpeed * (RAM.long - 0.06) + reachOf(cases);

const says = (w: World, foe: Foe, what: string, up = 1, forth = 0): void => void w.events.push({ kind: "own", what, ...ahead(foe, forth, 0, up) });
const slows = (cases: number): number => 1 + 0.08 * (PORTER.cases - cases);
const speedOf = ({ cases }: Porter): number => (cases === 0 ? BARE_SPEED : porter.tune.speed * slows(cases));
/** He turns like a cart: whoever runs round him sees his back. */
function wheels(foe: Man, to: number, dt: number, fast = foe.own.cases === 0 ? 6 : 1.15 + 0.35 * (PORTER.cases - foe.own.cases)): void {
  foe.heading += clamp(turnTo(foe.heading, to), -fast * dt, fast * dt);
}
function rests(foe: Man, after: After): void {
  moodOf(foe, "rest");
  foe.own.after = after;
  foe.own.tires = RAM.tires;
}

/** After a ram he goes back a little to throw, so that nobody who stays close to him keeps him from ever lifting his arms. */
const wantsRoom = (w: World, foe: Man): boolean => foe.own.does === "ram" && foe.own.cases > 0 && foe.own.throws && foe.t < STEPS_BACK && hasRoom(w, foe);

/** Seconds between two things he does are over, and he sees him: which will it be? */
function chooses(w: World, foe: Man, gap: number): Does | null {
  const { own } = foe;
  const rams = gap < porter.tune.near && own.tires === 0;
  const heaves = own.cases > 0 && own.throws && own.aims === 0 && gap > LUGGAGE.near && gap < LUGGAGE.far && hasRoom(w, foe);
  if (rams && heaves) return own.does === "ram" ? "heave" : "ram";
  if (rams && wantsRoom(w, foe)) return null;
  return heaves ? "heave" : rams ? "ram" : null;
}
function comesOn(w: World, foe: Man, dt: number): void {
  const { own } = foe;
  const { tune } = porter;
  const [gap, to] = [gapTo(w, foe), headingTo(foe, w.hero)];
  const way = wayTo(w, foe);
  const straight = foe.lost === 0 && Math.abs(turnTo(way, to)) < 0.3;
  wheels(foe, way, dt);
  const free = mayAttack(w, foe);
  const level = Math.abs(w.hero.y - foe.y) < 1.6;
  if (free && foe.t > 0.35 && straight && Math.abs(turnTo(foe.heading, to)) < 0.3 && sees(w, foe, w.hero)) {
    const does = chooses(w, foe, gap);
    if (does === "heave" || (does === "ram" && level)) {
      moodOf(foe, "windup");
      [own.does, own.held] = [does, does === "heave"];
      tell(w, "windup", foe);
      return;
    }
  }
  if (own.holds) {
    const [hx, hz] = [foe.home.x - foe.x, foe.home.z - foe.z];
    const strays = Math.hypot(hx, hz);
    // On his rope he goes back to his place before he goes on.
    if (strays > LEASH) return go(foe, Math.atan2(hx, hz), 1, 0, speedOf(own));
    if (gap > tune.near) return strays > 0.4 ? go(foe, Math.atan2(hx, hz), 0.6, 0, speedOf(own)) : undefined;
  }
  // A cart goes where it looks.
  const ahead_ = Math.max(0, Math.cos(turnTo(foe.heading, way)));
  if (straight && gap < LUGGAGE.near + 0.5 && wantsRoom(w, foe)) return go(foe, to, -0.8 * ahead_, 0, speedOf(own));
  if (!straight || (free && nearerThan(w, foe) < attackersOf(w).near)) return go(foe, way, (straight ? clamp((gap - 2.2) * 1.4, -0.5, 1) : 1) * ahead_, 0, speedOf(own));
  const inward = clamp((gap - tune.ring) * 1.2, -0.7, 1);
  go(foe, to, inward * ahead_, own.cases === 0 ? 0.5 * foe.side * (1 - Math.abs(inward) * 0.6) : 0, speedOf(own));
}

function rams(w: World, foe: Man): void {
  const { own, t } = foe;
  const { tune } = porter;
  const { hero } = w;
  const [s, c] = [Math.sin(foe.heading), Math.cos(foe.heading)];
  const [dx, dz] = [hero.x - foe.x, hero.z - foe.z];
  const [forth, aside] = [dx * s + dz * c, Math.abs(dx * c - dz * s)];
  if (!foe.struck && forth > -0.2 && forth < reachOf(own.cases) && aside < RAM.half + 0.25 && Math.abs(hero.y - foe.y) < 1.4 && hurt(w, RAM.damage, foe, RAM.push)) {
    foe.struck = true;
    says(w, foe, "porter-rams", 1, 1.2);
    foe.t = Math.max(foe.t, RAM.long - 0.1);
  }
  const speed = tune.lungeSpeed * smooth(0, 0.12, t) * (1 - 0.8 * smooth(RAM.long - 0.1, RAM.long, foe.t));
  [foe.vx, foe.vz] = [s * speed, c * speed];
  if (t > 0.14 && foe.pace.ahead < speed * 0.45) {
    const { what } = castRay(w, [foe.x, foe.y + 0.35, foe.z], [s, 0, c], tune.radius + 0.35, { solid: true, floors: false });
    if (what) {
      [foe.vx, foe.vz] = [0, 0];
      const case_ = bursts(w, what as { tag?: string; id?: string });
      rests(foe, "crash");
      return says(w, foe, case_ ? "porter-trips" : "porter-crashes", 1, 0.8);
    }
  }
  if (foe.t >= RAM.long) rests(foe, "spent");
}

/** Under his own luggage. The answer says whether he has nothing else in mind. */
function isDown(w: World, foe: Man, dt: number): boolean {
  const { own } = foe;
  if (own.toppled) {
    [own.toppled, own.down, own.held] = [false, 0, false];
    says(w, foe, "porter-topples", 1.8, 0.2);
  } else if (own.down !== null) {
    if (passes(own.down, dt, BURIED.lands)) {
      says(w, foe, "porter-buried", 0.6, 0.3);
      rupture(w, foe, ahead(foe, 0.3), FALLS.r, FALLS.more + FALLS.points * own.cases, FALLS.push);
      deal(w, foe, "rupture", { points: FALLS.own * own.cases });
      if (!w.foes.includes(foe)) return true;
    }
    if (passes(own.down, dt, BURIED.off)) {
      own.cases = 0;
      says(w, foe, "porter-rages", 0.8, 0.3);
    }
    own.down += dt;
  }
  if (own.down === null) return false;
  if (own.down >= BURIED.lasts) {
    own.down = null;
    own.cases = 0;
    moodOf(foe, "chase");
    return false;
  }
  if (foe.mood !== "stagger") moodOf(foe, "stagger");
  return true;
}

export const porter: FoeKind = {
  says: "His tower of luggage stops every bullet — strike the badge on his chest when he lifts a case.",
  tune: {
    ...PLAIN, tall: 2.4, radius: 0.6, weakRadius: 0.17, faces: 1, health: 170, speed: 2.1, rise: 1.2, heavy: true,
    near: 5, ring: 4.4, windup: PORTER.windup, lunge: PORTER.ram, lungeSpeed: 7.6, reach: reachOf(PORTER.cases), stops: 1.1, damage: RAM.damage, rest: PORTER.spent, flinch: 0.3, stagger: 1, kick: 0.7,
  },
  shapes,
  starts(_, foe: Man, own) {
    foe.own = {
      cases: typeof own.cases === "number" ? clamp(Math.round(own.cases), 0, PORTER.cases) : PORTER.cases, throws: own.throws !== false, waits: typeof own.waits === "number" ? own.waits : 0, holds: own.holds === true,
      does: "ram", after: "waits", held: false, toppled: false, down: null, knocked: false, aims: 2, tires: 0.6, flies: null,
    };
  },
  think(w, foe: Man, dt) {
    const { own } = foe;
    const { hero } = w;
    [foe.vx, foe.vz] = [0, 0];
    if (own.flies) own.flies = follows(w, own.flies);
    tidies(w);
    [own.aims, own.tires] = [Math.max(0, own.aims - dt), Math.max(0, own.tires - dt)];
    if (foe.mood === "held") return;
    if (isDown(w, foe, dt)) return;
    // Whoever is struck while he lifts sets it down again.
    if (foe.mood !== "windup" && foe.mood !== "lunge") own.held = false;
    const to = headingTo(foe, hero);
    switch (foe.mood) {
      case "rise":
        if (foe.t < porter.tune.rise) break;
        if (own.waits > 0) rests(foe, "waits");
        else moodOf(foe, "chase");
        break;
      case "chase":
        comesOn(w, foe, dt);
        break;
      case "windup":
        if (own.does === "heave") {
          if (foe.t < HEAVE) {
            face(foe, to, dt, 0.09);
            break;
          }
        } else {
          if (foe.t < RAM_AIMS) face(foe, to, dt, 0.16);
          if (foe.t < porter.tune.windup) break;
        }
        moodOf(foe, "lunge");
        tell(w, "lunge", foe);
        break;
      case "lunge":
        if (own.does === "ram") {
          rams(w, foe);
          break;
        }
        if (own.held && foe.t >= LEAVES) {
          own.held = false;
          own.cases--;
          own.flies = throwCase(w, foe, own.cases);
          foe.struck = true;
        }
        if (foe.t < TOSS) break;
        own.aims = RAM.aims;
        rests(foe, "rest");
        break;
      case "rest":
        if (own.after === "waits") {
          if (!own.knocked && (gapTo(w, foe) > own.waits || Math.abs(hero.y - foe.y) > 2)) break;
          moodOf(foe, "chase");
        } else if (foe.t >= PORTER[own.after]) moodOf(foe, "chase");
        break;
      case "flinch":
      case "stagger":
        if (foe.t >= porter.tune[foe.mood]) moodOf(foe, "chase");
    }
  },
  takes(w, foe: Man, { points, weak }) {
    const { own } = foe;
    own.knocked = true;
    if (weak && own.held && own.down === null && (foe.mood === "lunge" || foe.t >= BARES)) own.toppled = true;
    if (points === 0) says(w, foe, "porter-clang", 1.3, 0.9);
    return points;
  },
  falls: (w) => clears(w),
  volumes(foe: Man, w) {
    const { act, t } = porter.doing(foe, w);
    const stance = stanceOf(act, t ?? 0);
    const { cases, held, down } = foe.own;
    const list: Volume[] = [];
    const put = (on: "hips" | "chest" | "rack", x: number, y: number, z: number, r: number, more: Partial<Volume> = {}): void => {
      const at = carried({ x, y, z }, on, stance);
      list.push({ ...ahead(foe, at.z, at.x, at.y), r, ...more });
    };
    const bent = stance.lean + stance.chest;
    const guards = bent > 0.75 && cases > 0 ? { worth: LOW } : {};
    for (const x of [-0.25, 0.25]) list.push({ ...ahead(foe, 0.02, x, 0.24), r: 0.2, ...guards });
    put("hips", 0, 0.66, 0, 0.4);
    put("chest", 0, 1.16, 0, 0.42);
    for (const x of [-0.38, 0.38]) put("chest", x, 1.28, 0, 0.24);
    put("chest", 0, 1.32, 0.48, 0.17, guards);
    // On the floor around him it covers nothing.
    if (down === null || down < BURIED.lands) CASES.slice(0, held ? cases - 1 : cases).forEach(({ x, y, z, hw, hd, hh }) => {
      const r = Math.max(hh, hd * 0.8);
      for (const k of [-1, 0, 1]) put("rack", x + k * (hw - r), y, z, r, { worth: 0 });
    });
    const facing = Math.abs(turnTo(foe.heading, headingTo(foe, w.hero))) < 1.3;
    if (facing && (bent < 0.75 || cases === 0)) put("chest", BADGE.x, BADGE.y, BADGE.z, porter.tune.weakRadius, { weak: true });
    return list;
  },
  danger: ({ mood, t, own, struck }: Man) => (own.does !== "ram" || own.down !== null ? null : mood === "windup" ? PORTER.windup - t : mood === "lunge" && !struck ? 0 : null),
  doing(foe: Man) {
    const { mood, t, own } = foe;
    if (own.down !== null) return { act: "buried", t: own.down };
    switch (mood) {
      // In the arms of starlight he hangs as if struck.
      case "held": return { act: "stagger", t: 0.3 };
      case "chase": return { act: isMoving(foe) ? (own.cases ? "walk" : "run") : own.cases ? "guard" : "idle", t: null };
      case "windup": return { act: own.does === "heave" ? "heave" : "windup", t };
      case "lunge": return { act: own.does === "heave" ? "toss" : "ram", t };
      case "rest": return own.after === "waits" ? { act: "idle", t: null } : { act: own.after, t };
      default: return { act: mood, t };
    }
  },
};
/** Seconds of the warning for which he still turns after him. */
const RAM_AIMS = PORTER.windup * 0.72;
