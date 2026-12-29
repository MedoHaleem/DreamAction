import { castRay, footing } from "../ground";
import { face, gapTo, go, mayAttack, wayTo } from "../minds";
import { ahead, clamp, flatGap, type Foe, type FoeKind, headingTo, hurt, leadOn, moodOf, PLAIN, sees, smooth, tell, turnTo, type Volume, type World } from "../world";
import { shapes } from "./hound-shapes";

/**
 * The Hound never comes straight. It runs a wide circle around him, two of them on opposite sides, so that he can only
 * look at one; it leaps at his back as soon as he looks away, and from the front when he has watched it for too long.
 * A leap that misses ends in a skid, on its side and with its ribs open towards him.
 */
export const HOUND = {
  /** How far around him it runs, and how much this breathes in and out. */
  ring: 6, sways: 0.7,
  /** How much faster it runs while it is still far away. */
  comes: 1.3,
  /** Radians between two of them, seen from him, that are as good as opposite sides. */
  opposite: 2.6,
  /** Seconds he may watch it. */
  patience: 4,
  /** Radians beside what he looks at from which he no longer sees it, for how long, and how long it always runs first. */
  blind: 1.1, glimpse: 0.3, shows: 1,
  /** At his shoulders from behind: high, hard, and it throws him forward. Its teeth are at him after `flies` seconds. */
  leap: { warns: 0.66, lasts: 0.5, flies: 0.35, damage: 12, push: 5 },
  /** At his legs when he watches: flat, quicker, and with a longer warning. */
  snap: { warns: 0.8, lasts: 0.44, flies: 0.3, damage: 8, push: 0 },
  /** It aims until this share of its warning is over, and leaps so far beyond him, but never further than `most`. */
  aims: 0.7, beyond: 1, most: 7.8,
  /** How far it reckons with where he is running to; who turns round or dodges once it has set its mind gets away. */
  leads: 0.6,
  /** A miss: metres and seconds of the skid, how far it swings round, and how long it lies. */
  skid: 1.5, skids: 0.5, swings: 1.5, lies: 1.9,
  /** A hit: it pushes off him backwards. */
  springs: 0.6, back: 3.4,
  /** How far from him it bites, so that its jaws are at him and its head is not in him. */
  bites: 0.95,
  /** Seconds of his patience that are over when it first comes, and when it comes alone: nobody is to fell it before it has hunted. */
  hungry: 2.6, alone: 3.2,
  /** Seconds after which it is no longer a drawing, but stands there and can be shot. */
  stands: 1.1,
  /** What a shot at its body is worth while it stands, and at a gallop, when most of it goes through between the strokes. */
  thin: 0.5, blur: 0.3,
  /** At a gallop its legs and ribs pass before the tangle: metres of it that can be met then. */
  glints: 0.075,
} as const;

interface Prowl {
  /** Which way round it runs: 1 keeps him on its left. */
  round: 1 | -1;
  /** Seconds it has been in the circle, and for which he has not seen it. */
  circles: number;
  unseen: number;
  /** Seconds since it last turned round. */
  turned: number;
  low: boolean;
  /** The way of its leap, and how fast it is. */
  aim: number;
  fast: number;
  /** Seconds it has lain there after a miss, or null: a shot at its body does not get it up. */
  lying: number | null;
}
type Hound = Foe<Prowl>;

// ---------- Where its body is ----------

/** Seconds, then its breast up and ahead, how far it nods and tips, and its neck: metres and radians. Its model stands by the same numbers. */
type Key = readonly [t: number, up: number, forth: number, nod: number, tip: number, neck: number];
const RUNS: Key = [0, -0.035, 0, 0.02, 0, 0.3];
export const STANCES: Readonly<Record<string, readonly Key[]>> = {
  idle: [[0, 0, 0, 0, 0, 0]],
  run: [RUNS], runL: [RUNS], runR: [RUNS],
  rise: [[0, 0, 0, 0, 0, 0]],
  windup: [[0, -0.03, 0, 0, 0, 0.25], [0.1, 0.1, 0.02, -0.2, 0, 0.05], [0.24, -0.36, -0.08, 0.2, 0, 0.18], [0.33, -0.31, -0.12, 0.15, 0, 0.16], [0.54, -0.34, -0.22, 0.1, 0, 0.2], [0.66, -0.35, -0.29, 0.02, 0, 0.2]],
  leap: [[0, -0.31, -0.25, -0.1, 0, 0.1], [0.07, 0.08, 0.04, -0.5, 0, 0.2], [0.24, 0.36, 0.06, -0.16, 0, 0.22], [0.35, 0.52, 0.05, -0.05, 0, 0.1], [0.42, 0.3, 0.04, 0.2, 0, 0], [0.5, -0.04, 0, 0.34, 0, -0.2]],
  snarl: [[0, -0.03, 0, 0, 0, 0.25], [0.12, 0.09, -0.04, -0.22, 0, -0.2], [0.25, -0.21, -0.07, 0.36, 0, -0.12], [0.31, -0.16, 0.03, 0.27, 0, -0.04], [0.41, -0.21, -0.06, 0.35, 0, -0.12], [0.47, -0.15, 0.04, 0.26, 0, -0.04], [0.58, -0.21, -0.07, 0.35, 0, -0.12], [0.7, -0.23, -0.17, 0.2, 0, 0.16], [0.8, -0.23, -0.21, 0.12, 0, 0.3]],
  snap: [[0, -0.2, -0.17, 0.04, 0, 0.3], [0.08, -0.17, 0.05, -0.08, 0, 0.45], [0.2, -0.25, 0.08, 0, 0.14, 0.5], [0.32, -0.25, 0.05, 0.06, 0.06, 0.45], [0.44, -0.14, 0, 0.12, 0, 0.15]],
  // Off his shoulders after a leap, and off his legs after a snap.
  spring: [[0, 0.44, 0.02, -0.1, 0, 0.1], [0.11, 0.42, -0.04, -0.46, 0, 0.35], [0.31, -0.17, -0.02, 0.14, 0, 0.2], [0.44, -0.03, 0, 0.02, 0, 0.12], [0.6, -0.03, 0, 0, 0, 0.25]],
  recoil: [[0, -0.12, 0.02, -0.04, 0, 0.3], [0.12, 0.1, -0.04, -0.4, 0, 0.35], [0.3, -0.12, -0.02, 0.1, 0, 0.2], [0.44, -0.03, 0, 0.02, 0, 0.12], [0.6, -0.03, 0, 0, 0, 0.25]],
  sprawl: [[0, -0.06, 0, 0.2, 0, -0.1], [0.14, -0.2, 0, 0.08, -0.32, 0], [0.32, -0.24, 0, 0, -0.2, 0.05], [0.5, -0.43, 0, 0, 1.12, 0.1], [0.58, -0.405, 0, 0, 0.98, 0.1], [0.66, -0.43, 0, 0, 1.08, 0.15], [0.9, -0.38, 0, 0, 0.84, -0.35], [1.04, -0.425, 0, 0, 1.08, 0.25], [1.12, -0.42, 0, 0, 1.04, 0.15], [1.46, -0.43, 0, 0, 1.05, -0.1], [1.66, -0.3, 0, -0.06, 0.25, 0], [1.78, -0.14, 0, 0.12, -0.05, 0.05], [1.9, -0.04, 0, 0, 0, 0.2]],
  flinch: [[0, -0.03, 0, 0, 0, 0.3], [0.07, -0.1, -0.03, 0.16, 0.1, 0.05], [0.25, -0.03, 0, 0.02, 0, 0.3]],
  stagger: [[0, -0.03, 0, 0, 0, 0.2], [0.1, 0.06, -0.06, -0.26, 0.12, -0.35], [0.3, -0.29, -0.04, 0.3, 0.2, 0.05], [0.48, -0.26, -0.04, 0.26, 0.12, 0.3], [0.66, -0.14, 0, 0.1, -0.06, 0.2], [0.85, -0.02, 0, 0, 0, 0.1]],
  death: [[0, -0.03, 0, 0, 0, 0.1], [0.12, 0.08, -0.05, -0.3, -0.1, -0.5], [0.36, -0.26, 0.02, 0.28, 0.2, 0], [0.56, -0.43, 0, 0, 1.3, 0.1], [0.64, -0.4, 0, 0, 1.2, 0.1], [0.74, -0.43, 0, 0, 1.35, 0.1], [1.3, -0.48, 0, 0, 1.45, 0.1]],
};
export interface Stance {
  up: number;
  forth: number;
  nod: number;
  tip: number;
  neck: number;
}
export function stanceOf(act: string, t: number | null): Stance {
  const keys = STANCES[act] ?? STANCES.idle!;
  const next = keys.findIndex(([at]) => at > (t ?? 0));
  const [a, b] = next < 0 ? [keys.at(-1)!, keys.at(-1)!] : next === 0 ? [keys[0]!, keys[0]!] : [keys[next - 1]!, keys[next]!];
  const k = a === b ? 0 : smooth(a[0], b[0], t ?? 0);
  const at = (i: number): number => a[i]! + (b[i]! - a[i]!) * k;
  return { up: at(1), forth: at(2), nod: at(3), tip: at(4), neck: at(5) };
}

/** Joints as modelled, up and ahead: the breast, which carries all the others, and the root of the neck. */
const [BREAST, NECK] = [[0.66, 0.16], [0.7, 0.25]] as const;
/** Places of its body as modelled, up and ahead. */
export const PLACES = { tangle: [0.48, 0.113], cage: [0.53, 0.1], head: [0.85, 0.46], throat: [0.74, 0.31], haunch: [0.62, -0.17] } as const;
const turned = ([y, z]: readonly [number, number], [cy, cz]: readonly [number, number], a: number): [number, number] => {
  const [dy, dz] = [y - cy, z - cz];
  return [cy + dy * Math.cos(a) - dz * Math.sin(a), cz + dy * Math.sin(a) + dz * Math.cos(a)];
};
/** Where one of them is now: to its left, up and ahead, in its own metres. */
export function placeOf(name: keyof typeof PLACES, { up, forth, nod, tip, neck }: Stance): [left: number, up: number, forth: number] {
  const own = name === "head" || name === "throat" ? turned(PLACES[name], NECK, neck) : PLACES[name];
  const [y, z] = turned(own as [number, number], BREAST, nod);
  const over = y - BREAST[0];
  return [-over * Math.sin(tip), BREAST[0] + over * Math.cos(tip) + up, z + forth];
}
const SIZES = { tangle: 0.09, cage: 0.19, head: 0.15, throat: 0.15, haunch: 0.18 } as const;

// ---------- The hunt ----------

/** Where it is, as he sees it: the heading from him to it. */
const bearing = (w: World, foe: Foe): number => headingTo(w.hero, foe);
const mates = (w: World, foe: Foe): Hound[] => w.foes.filter((other) => other !== foe && other.who === "hound" && other.mood !== "rise" && other.mood !== "held") as Hound[];

/** Whether it can run that way for the next metre and a half. */
function isFree(w: World, foe: Foe, heading: number): boolean {
  const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
  const there = footing(w, { x: foe.x + sin * 1.3, y: foe.y, z: foe.z + cos * 1.3 });
  return there !== null && Math.abs(there.y - foe.y) < 0.6 && castRay(w, [foe.x, foe.y + 0.65, foe.z], [sin, 0, cos], 1.5, { solid: true, floors: false }).what === null;
}

/** Runs its circle; `spread` keeps the pack evenly around him. */
function prowl(w: World, foe: Hound, dt: number): void {
  const { own } = foe;
  const { hero } = w;
  const gap = gapTo(w, foe);
  own.turned += dt;
  if (!sees(w, foe, hero, 0.7)) {
    own.circles = Math.max(0, own.circles - dt);
    face(foe, wayTo(w, foe), dt, 0.14);
    go(foe, foe.heading, 0.9);
    return;
  }
  foe.lost = 0;
  const at = bearing(w, foe);
  const wide = HOUND.ring + HOUND.sways * Math.sin(w.dream * 1.1 + foe.id * 2.4);
  // Far away it winds itself in, and even then it never comes straight.
  const inward = clamp((gap - wide) * 0.42, -0.95, 1.12);
  const way = (more = 0): number => at + own.round * (Math.PI / 2 + Math.min(1.35, inward + more));
  const free = [0, 0.35, 0.7, -0.4, 1.05].find((more) => isFree(w, foe, way(more)));
  if (free === undefined && own.turned > 0.7) {
    // Something is in the way: the whole pack turns round, so that it stays spread.
    for (const one of [foe, ...mates(w, foe)]) [one.own.round, one.own.turned] = [-one.own.round as 1 | -1, 0];
  }
  let spread = 0;
  const pack = mates(w, foe);
  // Two part to both sides; as soon as they stand opposite each other, the younger one turns round and they go on the same way.
  if (own.turned > 0.7 && pack.some((other) => other.id < foe.id && other.own.round !== own.round && Math.abs(turnTo(at, bearing(w, other))) > HOUND.opposite)) [own.round, own.turned] = [-own.round as 1 | -1, 0];
  if (pack.length > 0 && pack.every((other) => other.own.round === own.round)) {
    const round = Math.PI * 2;
    const before = pack.map((other) => ((((bearing(w, other) - at) * own.round) % round) + round) % round);
    const [ahead_, behind] = [Math.min(...before), round - Math.max(...before)];
    spread = clamp((ahead_ - behind) * 0.24, -0.36, 0.34);
  }
  const to = way(free ?? 0);
  const off = Math.abs(turnTo(foe.heading, to));
  face(foe, to, dt, 0.17);
  go(foe, foe.heading, (gap > HOUND.ring + 2.5 ? HOUND.comes : 1 + spread) * (1 - 0.45 * Math.min(1, off / 1.6)));
}

function think(w: World, foe: Hound, dt: number): void {
  const { own } = foe;
  const { hero } = w;
  const { tune } = hound;
  const gap = gapTo(w, foe);
  const level = Math.abs(hero.y - foe.y) < 1.4;
  switch (foe.mood) {
    case "rise":
      [foe.vx, foe.vz] = [0, 0];
      if (foe.t < tune.rise) break;
      if (!w.foes.some((other) => other !== foe && other.who === "hound")) own.circles = Math.max(own.circles, HOUND.alone);
      moodOf(foe, "chase");
      break;
    case "chase": {
      own.lying = null;
      prowl(w, foe, dt);
      const hunts = level && gap > 1.8 && gap < HOUND.ring + 1.6 && sees(w, foe, hero, 0.7);
      if (hunts) own.circles += dt;
      own.unseen = hunts && Math.abs(turnTo(hero.yaw, bearing(w, foe))) > HOUND.blind ? own.unseen + dt : 0;
      const behind = own.unseen > HOUND.glimpse && own.circles > HOUND.shows;
      if (!hunts || !(behind || own.circles > HOUND.patience) || !mayAttack(w, foe)) break;
      // One after the other: he may answer to each of them.
      if (mates(w, foe).some(({ mood }) => mood === "windup" || mood === "lunge")) break;
      own.low = !behind;
      own.aim = foe.heading;
      own.fast = Math.hypot(foe.vx, foe.vz);
      moodOf(foe, "windup");
      tell(w, "windup", foe);
      break;
    }
    case "windup": {
      const { warns, lasts, flies } = HOUND[own.low ? "snap" : "leap"];
      // It throws itself round out of the run.
      const left = Math.max(0, 1 - foe.t / 0.2) * own.fast * 0.7;
      [foe.vx, foe.vz] = [Math.sin(own.aim) * left, Math.cos(own.aim) * left];
      if (foe.t < warns * HOUND.aims) face(foe, headingTo(foe, leadOn(w, warns - foe.t + flies, HOUND.leads)), dt, 0.22);
      if (foe.t < warns) break;
      own.aim = foe.heading;
      own.fast = Math.min(HOUND.most, flatGap(foe, leadOn(w, flies, HOUND.leads)) + HOUND.beyond) / lasts;
      moodOf(foe, "lunge");
      tell(w, "lunge", foe);
      break;
    }
    case "lunge": {
      const { lasts, damage, push } = HOUND[own.low ? "snap" : "leap"];
      const goes = (fast: number): void => void ([foe.vx, foe.vz] = [Math.sin(own.aim) * fast, Math.cos(own.aim) * fast]);
      goes(own.fast);
      const before = Math.abs(turnTo(own.aim, headingTo(foe, hero))) < 1.2;
      if (gap < tune.reach && before && level && hurt(w, damage, foe, push)) {
        const jaws = ahead(foe, 0.6, 0, own.low ? 0.5 : 1);
        w.events.push({ kind: "own", what: "hound-bites", ...jaws });
        foe.struck = true;
        // It ends where its teeth reach him, not inside him.
        goes((gap - HOUND.bites) / dt);
        own.lying = null;
        foe.rests = HOUND.springs;
        moodOf(foe, "rest");
        break;
      }
      const held = foe.t > 0.1 && foe.pace.ahead < own.fast * 0.3;
      if (foe.t < lasts && !held) break;
      own.fast = held ? 0 : (HOUND.skid * 2) / HOUND.skids;
      own.lying = 0;
      foe.rests = HOUND.lies;
      moodOf(foe, "rest");
      w.events.push({ kind: "own", what: "hound-skids", x: foe.x, y: foe.y, z: foe.z });
      break;
    }
    case "rest": {
      [foe.vx, foe.vz] = [0, 0];
      if (own.lying === null) {
        const back = Math.max(0, 1 - foe.t / 0.34) * HOUND.back;
        [foe.vx, foe.vz] = [-Math.sin(own.aim) * back, -Math.cos(own.aim) * back];
      } else {
        own.lying = foe.t;
        const left = Math.max(0, 1 - foe.t / HOUND.skids) * own.fast;
        [foe.vx, foe.vz] = [Math.sin(own.aim) * left, Math.cos(own.aim) * left];
        // It swings round as it slides, and its left side comes to lie towards him.
        foe.heading = own.aim + HOUND.swings * smooth(0, HOUND.skids * 0.9, foe.t);
      }
      if (foe.t < foe.rests) break;
      begins(w, foe);
      moodOf(foe, "chase");
      break;
    }
    case "flinch":
      if (own.lying !== null) {
        [foe.mood, foe.t] = ["rest", own.lying + dt];
        break;
      }
      // It stumbles, and runs on; it does not forget what it came for.
      own.circles += dt;
      go(foe, foe.heading, 0.65);
      if (foe.t >= tune.flinch) moodOf(foe, "chase");
      break;
    case "stagger": {
      const left = own.lying === null ? Math.max(0, 1 - foe.t / 0.28) * 0.5 : 0;
      go(foe, foe.heading, left);
      if (foe.t < tune.stagger) break;
      begins(w, foe);
      moodOf(foe, "chase");
      break;
    }
    case "held":
  }
}
/** Back to its circle, and away from the one that is nearest there. */
function begins(w: World, foe: Hound): void {
  const { own } = foe;
  [own.circles, own.unseen, own.lying] = [0, 0, null];
  const at = bearing(w, foe);
  const beside = mates(w, foe).map((other) => turnTo(at, bearing(w, other))).sort((a, b) => Math.abs(a) - Math.abs(b))[0];
  if (beside !== undefined && Math.abs(beside) < HOUND.opposite) [own.round, own.turned] = [beside > 0 ? -1 : 1, 0];
}

export const hound: FoeKind = {
  says: "It hunts your blind spot from the flanks — watch for its leap and punish the skid.",
  tune: {
    ...PLAIN, radius: 0.36, weakRadius: SIZES.tangle, faces: 0, health: 25, speed: 5.7, tall: 1.05, rise: 1.1,
    near: 7.6, ring: HOUND.ring, windup: HOUND.leap.warns, lunge: HOUND.leap.lasts, lungeSpeed: 13, reach: 1, damage: HOUND.leap.damage, rest: HOUND.springs, flinch: 0.25, stagger: 0.85, kick: 2, stops: 0,
  },
  shapes,
  starts(w, foe) {
    // Those too that are only just getting up.
    const pack = w.foes.filter((other) => other !== foe && other.who === "hound" && other.own) as Hound[];
    const first = pack[0]?.own.round ?? foe.side;
    foe.own = { round: pack.length % 2 ? -first as 1 | -1 : first, circles: HOUND.hungry, unseen: 0, turned: 9, low: false, aim: foe.heading, fast: 0, lying: null } satisfies Prowl;
  },
  think,
  // Until its teeth are at him he is told where it comes from.
  danger({ mood, t, own, struck }: Hound) {
    const { warns, flies } = HOUND[own.low ? "snap" : "leap"];
    return mood === "windup" ? warns - t + flies : mood === "lunge" && !struck ? Math.max(0, flies - t) : null;
  },
  volumes(foe, w) {
    const { act, t } = hound.doing(foe, w);
    // A drawing on the floor cannot be shot.
    if (act === "rise" && (t ?? 0) < HOUND.stands) return [];
    const stance = stanceOf(act, t);
    const ball = (name: keyof typeof PLACES, more: Partial<Volume> = {}): Volume => {
      const [left, up, forth] = placeOf(name, stance);
      return { ...ahead(foe, forth, left, up), r: SIZES[name], ...more };
    };
    // It is drawn with a few strokes: what is aimed at its body goes through between them, unless it lies there.
    const open = act === "sprawl";
    const runs = act.startsWith("run") || act === "flinch";
    const thin = { worth: open ? 1 : runs ? HOUND.blur : HOUND.thin };
    const front = runs ? thin : {};
    const list = [ball("tangle", { weak: true, ...(open ? { r: 0.22 } : runs && { r: HOUND.glints }) }), ball("cage", thin), ball("throat", front), ball("head", front), ball("haunch", thin)];
    // Its legs, as long as it stands on them.
    if (Math.abs(stance.tip) < 0.5) for (const forth of [0.21, -0.21]) list.push({ ...ahead(foe, forth, 0, 0.24 + Math.max(0, stance.up)), r: 0.15, ...thin });
    return list;
  },
  doing({ mood, t, own, pace }: Hound) {
    switch (mood) {
      case "chase": return Math.hypot(pace.ahead, pace.left) < 0.4 ? { act: "idle", t: null } : { act: own.circles === 0 ? "run" : own.round > 0 ? "runL" : "runR", t: null };
      case "held": return { act: "idle", t: null };
      case "windup": return { act: own.low ? "snarl" : "windup", t };
      case "lunge": return { act: own.low ? "snap" : "leap", t };
      case "rest": return { act: own.lying !== null ? "sprawl" : own.low ? "recoil" : "spring", t };
      default: return { act: mood, t };
    }
  },
};
