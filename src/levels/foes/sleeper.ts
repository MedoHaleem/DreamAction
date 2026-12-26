import { breakBar, isBetween } from "../bars";
import { type Attack, type BossPlan, bossDanger, bossDoing, bossMind, bossOwn, bossTakes, hasPiece, type Piece, piecesLeft } from "../boss";
import { breathOf, BREATH } from "../breath";
import { rowOf } from "../hits";
import { face, gapTo } from "../minds";
import { ahead, blow, clamp, drawIn, type Foe, type FoeKind, type FoeTune, headingTo, hurt, isClear, layZone, leadOn, passes, PLAIN, throwBolt, turnTo, type Volume, type World } from "../world";
import { shapes } from "./sleeper-shapes";
import { LULLABY, SHOULDERS, type SleeperOwn, UNDER, UNDER_AT, UNDER_ATTACKS, underPlan } from "./sleeper-under";

/**
 * The Kept Bed: an iron four-poster on bent crutches, with somebody nailed in under its sheets. It breathes with the house,
 * and on the inhale it draws in whatever stands before it. What gets up when it has broken is in `sleeper-under.ts`.
 */

/** Three buckles of brass hold the straps. With each that goes its pull grows narrower, and the bars before its heart gape. */
export const LATCHES = { latchL: { health: 220 }, latchR: { health: 220 }, latchF: { health: 220 } } as const satisfies Record<string, Piece>;
/** Where they sit: to its left, up and ahead. */
export const LATCH_AT = { latchL: [1.1, 1.55, -0.96], latchR: [-1.1, 1.55, -0.96], latchF: [0, 1.5, -1.85] } as const;

/** A front post comes down like a crutch, and the floor rings. */
export const STOMP = { seconds: 2.5, marks: 0.12, lands: 0.95, r: 1.9, far: 3.4, damage: 18, ring: { r: 2.2, wide: 0.6, fast: 8, lasts: 0.75, damage: 14 } } as const;
/** The sheets fill, and it draws the air in; whoever has not found stone to stand behind is brought to its bars. */
export const GASP = { seconds: 4.4, draws: 1.15, bites: 3.2, speed: 3, half: 1.15, narrows: 0.25, near: 3.5, cone: 0.75, damage: 20 } as const;
/** Four of the bars out of its headboard, side by side, with room for him between each two. */
export const BARS = { seconds: 2.4, throws: 1.05, count: 4, apart: 1.8, fast: 13, up: 1.15, from: 1.7, damage: 15 } as const;
/** It breaks through the grate with its last blow, and what is left of it slides down the spillway. */
export const BREAKS = { seconds: 3.4, leaps: 0.7, crashes: 1.9, slides: 6.5 } as const;
export const RISE = 2.4;
export const STAGGER = 3;
export const DEATH = 4.6;

type Bed = Foe<SleeperOwn>;

const stomp: Attack<SleeperOwn> = {
  seconds: STOMP.seconds, warn: STOMP.lands, near: 0, far: 6.5,
  step(w, foe: Bed, at, dt) {
    if (at < STOMP.marks) face(foe, headingTo(foe, w.hero), dt, 0.3);
    if (passes(at - dt, dt, STOMP.marks)) {
      foe.heading += clamp(turnTo(foe.heading, headingTo(foe, w.hero)), -0.6, 0.6);
      layZone(w, foe, ahead(foe, clamp(gapTo(w, foe), 1.6, STOMP.far)), { kind: "sleeper-stomp", r: STOMP.r, warn: STOMP.lands - at, lasts: 0.14, damage: STOMP.damage, push: 5 });
    }
    if (!passes(at - dt, dt, STOMP.lands)) return;
    const zone = w.zones.find(({ by, kind }) => by === foe.id && kind === "sleeper-stomp");
    const { ring } = STOMP;
    const on = zone ?? ahead(foe, 2);
    blow(w, foe, on);
    layZone(w, foe, on, { kind: "sleeper-ring", r: ring.r, inner: ring.r - ring.wide, grows: ring.fast, tall: 0.5, warn: 0, lasts: ring.lasts, damage: ring.damage, push: 4 });
  },
};
/** Half of the cone in which it draws, by what is left of its buckles. */
export const pullOf = (foe: Foe<SleeperOwn>): number => GASP.half - GASP.narrows * (3 - piecesLeft(foe));
const gasp: Attack<SleeperOwn> = {
  seconds: GASP.seconds, warn: GASP.bites, near: 3, far: 15, weight: 2.2,
  // Only with the house: early enough in its inhale that both draw together.
  may: (w) => breathOf(w) > BREATH.every - 0.9 || breathOf(w) < 1.4,
  step(w, foe: Bed, at, dt) {
    const { hero } = w;
    if (at < GASP.draws) face(foe, headingTo(foe, hero), dt, 0.1);
    if (passes(at - dt, dt, GASP.draws)) blow(w, foe);
    if (at < GASP.draws || at > GASP.bites) return;
    const off = Math.abs(turnTo(foe.heading, headingTo(foe, hero)));
    // Behind a curb of stone, or beside the cone, the air stands still.
    const reaches = off < pullOf(foe) && isClear(w, [foe.x, foe.y + 0.9, foe.z], [hero.x, hero.y + 0.8, hero.z]);
    if (reaches) drawIn(w, foe, GASP.speed);
    if (!passes(at - dt, dt, GASP.bites)) return;
    foe.own.caught = off < GASP.cone && gapTo(w, foe) < GASP.near + 0.4 && reaches;
    if (foe.own.caught) hurt(w, GASP.damage, foe, 8);
  },
};
const slats: Attack<SleeperOwn> = {
  seconds: BARS.seconds, warn: BARS.throws, near: 5.5, far: 20,
  step(w, foe: Bed, at, dt) {
    if (at < BARS.throws - 0.25) face(foe, headingTo(foe, leadOn(w, 0.4, 0.4)), dt, 0.14);
    if (!passes(at - dt, dt, BARS.throws)) return;
    blow(w, foe, ahead(foe, BARS.from, 0, 2.4));
    const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
    // One of the four flies straight ahead of it: whoever does not step aside is met.
    const shift = (foe.own.last === "slats" && foe.side > 0 ? 1 : 0) + 1;
    for (let i = 0; i < BARS.count; i++) {
      const from = ahead(foe, BARS.from, (i - shift) * BARS.apart, BARS.up);
      throwBolt(w, foe, from, { vx: sin * BARS.fast, vy: 0, vz: cos * BARS.fast }, { kind: "sleeper-bar", damage: BARS.damage, r: 0.28, lasts: 2, push: 4 });
    }
    foe.side = foe.side > 0 ? -1 : 1;
  },
};
export const BED_ATTACKS = { stomp, gasp, slats } as const;

const plan: BossPlan<SleeperOwn> = {
  attacks: BED_ATTACKS, keeps: 4.5, pause: [1.2, 0.95], falters: 360, hide: 0.4, turns: 0.07, pieces: LATCHES,
  breaks(w, foe, dt) {
    // Without a level there is no grate to break through.
    if (!w.level.beats.some(({ turns }) => turns)) return;
    const { home, t } = foe;
    const gap = Math.hypot(home.x - foe.x, home.z - foe.z);
    if (t < BREAKS.crashes) {
      const way = headingTo(foe, home);
      const left = Math.max(BREAKS.crashes - 0.2 - t, 0.1);
      if (t > BREAKS.leaps && gap > 0.05) [foe.vx, foe.vz] = [Math.sin(way) * Math.min(gap / left, 14), Math.cos(way) * Math.min(gap / left, 14)];
      face(foe, 0, dt, 0.06);
      return;
    }
    if (passes(t - dt, dt, BREAKS.crashes + dt)) w.events.push({ kind: "own", what: "grate-breaks", x: home.x, y: home.y, z: home.z });
    if (t < BREAKS.slides && foe.y < home.y - 0.3) foe.vz = 5.5;
  },
};
const tune: FoeTune = { ...PLAIN, radius: 1.45, weakRadius: 0.36, faces: 1, health: 1100, speed: 1.9, tall: 4.8, heavy: true, rise: RISE, stagger: STAGGER, near: 9, reach: 3.4, damage: 18 };

/** Balls along the frame, for the bed; along the back and down the neck, for what was under it. */
function volumes(foe: Bed, w: World): readonly Volume[] {
  const [up, out] = rowOf(w, foe);
  const seen = Math.cos(turnTo(foe.heading, headingTo(foe, w.hero)));
  if (foe.own.form) {
    // Its back goes down with the lantern that hangs from it.
    const low = clamp(up - UNDER_AT.lantern, -1, 0);
    const list: Volume[] = [{ ...ahead(foe, -0.85, 0, 1.85 + low), r: 0.48 }, { ...ahead(foe, -0.05, 0, 2.15 + low), r: 0.52 }, { ...ahead(foe, 0.72, 0, 2.1 + low), r: 0.48 }, { ...ahead(foe, 1.42, 0.4, Math.max(0.4, 1.05 + low)), r: 0.27 }];
    const { left, high, forth } = UNDER_AT.shoulder;
    for (const [side, s] of [["L", 1], ["R", -1]] as const) if (hasPiece(foe, `shoulder${side}`)) list.push({ ...ahead(foe, forth, left * s, high + low), r: 0.28, weak: true, piece: `shoulder${side}` });
    if (seen > -0.35) list.push({ ...ahead(foe, out, 0, up), r: UNDER.weakRadius, weak: true });
    return list;
  }
  const list: Volume[] = [{ ...ahead(foe, 0.75, 0, 1.95), r: 0.72 }, { ...ahead(foe, -0.75, 0, 1.95), r: 0.72 }, { ...ahead(foe, 1.3, 0.62, 2.6), r: 0.36 }, { ...ahead(foe, 1.3, -0.62, 2.6), r: 0.36 }];
  for (const [name, [left, high, forth]] of Object.entries(LATCH_AT)) if (hasPiece(foe, name)) list.push({ ...ahead(foe, forth, left, high), r: 0.3, weak: true, piece: name });
  if (seen > -0.15) list.push({ ...ahead(foe, out, 0, up), r: tune.weakRadius + 0.05 * (3 - piecesLeft(foe)), weak: true });
  return list;
}

/** What its second form does has a body, and names, of its own. */
const LAST: Readonly<Record<string, string>> = { idle: "under-idle", walk: "under-walk", stagger: "under-stagger" };

export const sleeper: FoeKind = {
  tune, shapes, volumes,
  boss: {
    title: "The Kept Bed", marks: [0.5], ends: DEATH, plan,
    bars: [{ title: "The Kept Bed", health: tune.health, marks: [0.5] }, { title: "What Slept Under", health: UNDER.health, marks: [0.5], tune: UNDER, plan: underPlan, secret: true }],
    turned: (_, foe: Bed) => void Object.assign(foe.own, { goal: null, due: null, caught: false, pieces: Object.fromEntries(Object.entries(SHOULDERS).map(([name, { health }]) => [name, health])) }),
  },
  starts: (_, foe, own) => void (foe.own = { ...bossOwn(own, LATCHES), goal: null, due: null, caught: false } satisfies SleeperOwn),
  think(w, foe: Bed, dt) {
    // On trial with an attack of its second form it loses the first one at once.
    if (foe.own.only !== null && foe.own.only in UNDER_ATTACKS && !foe.own.form && !isBetween(foe) && foe.mood !== "rise") breakBar(w, foe);
    bossMind(w, foe, dt);
    foe.own.due = bossDanger(foe);
  },
  takes(w, foe: Bed, hit) {
    const sings = hit.weak && foe.attack === "lullaby" && foe.at < LULLABY.sings;
    const cost = bossTakes(w, foe, hit) * (sings ? 1.5 : 1);
    // A hit in the lantern breaks the song off.
    if (sings && foe.attack === "lullaby") Object.assign(foe, { at: LULLABY.sings + 0.1 });
    return cost;
  },
  doing(foe: Bed) {
    const now = bossDoing(foe);
    return foe.own.form ? { ...now, act: LAST[now.act] ?? now.act } : now;
  },
  danger: (foe) => (foe.own as SleeperOwn).due,
};
