import { type Attack, type BossOwn, type BossPlan, daze, hasPiece, type Piece, piecesLeft } from "../boss";
import { footing } from "../ground";
import { face } from "../minds";
import { ahead, blow, chance, type Foe, type FoeTune, flatGap, headingTo, hurt, isClear, layZone, passes, PLAIN, sees, type Spot, turnTo, type World } from "../world";

/**
 * What slept under the bed: the second form of the Kept Bed. It goes on four splinted limbs, quick and in jerks, and hides
 * in the dark that it breathes out itself. The seconds and metres here are the model's as well.
 */

export const UNDER: FoeTune = { ...PLAIN, radius: 0.95, weakRadius: 0.34, faces: 1, health: 1050, speed: 4.4, tall: 2.7, heavy: true, rise: 1, stagger: 2.7, near: 9, reach: 3, damage: 19 };
/** Where its buckles sit, and how high its lantern hangs while it stands. */
export const UNDER_AT = { shoulder: { left: 0.38, high: 2.07, forth: 1.18 }, lantern: 1.38 } as const;
export const SHOULDERS = { shoulderL: { health: 200 }, shoulderR: { health: 200 } } as const satisfies Record<string, Piece>;

/** It breathes the light out, runs round him in the dark with its lantern as the only streak, crouches, and is upon him. */
export const POUNCE = { seconds: 5.1, dark: 0.85, light: 2.25, lunges: 3, arrives: 3.45, long: 7.5, wide: 0.95, runs: 7.5, damage: 19, trips: 2 } as const;
/** Both long arms close before it, and then one of them is thrust out. */
export const SCISSOR = { seconds: 3, sweeps: 0.8, reach: 3.1, ahead: 1.5, damage: 16, marks: 0.95, thrusts: 1.7, long: 5.6, wide: 0.9, pierces: 15 } as const;
/** It rears and lets its lantern sing. Whoever stands behind a pier does not hear it. */
export const LULLABY = { seconds: 2.9, sings: 1.25, damage: 16, binds: 3 } as const;

/** What both forms keep in mind; `goal` and `due` belong to this one, `caught` to the bed's own breath. */
export interface SleeperOwn extends BossOwn {
  goal: Spot | null;
  /** Whether the bed has drawn him in to where it bites. */
  caught: boolean;
  /** Seconds until what is under way can hurt him, or null. */
  due: number | null;
}
type Under = Foe<SleeperOwn>;

/** Whether the light is out because of it. */
export const isDark = (foe: Foe): boolean => foe.attack === "pounce" && foe.at >= POUNCE.dark && foe.at < POUNCE.light;

/** A place so far from him, well to the side of where it is now, with floor all round and a clear way from there to him. */
function besideHim(w: World, foe: Foe): Spot {
  const { hero } = w;
  const now = headingTo(hero, foe);
  const side = chance(w) < 0.5 ? 1 : -1;
  for (const far of [6, 5, 7]) for (const off of [1.4, -1.4, 1, -1, 1.9, -1.9, 0.5, 2.6]) {
    const a = now + off * side;
    const at = { x: hero.x + Math.sin(a) * far, y: foe.y, z: hero.z + Math.cos(a) * far };
    const stands = [[0, 0], [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]].every(([dx, dz]) => footing(w, { x: at.x + dx!, y: at.y + 0.3, z: at.z + dz! }) !== null);
    if (stands && isClear(w, [hero.x, foe.y + 1.2, hero.z], [at.x, foe.y + 1.2, at.z])) return at;
  }
  return { x: foe.x, y: foe.y, z: foe.z };
}

const pounce: Attack<SleeperOwn> = {
  seconds: POUNCE.seconds, warn: POUNCE.lunges, near: 3, far: 18,
  step(w, foe: Under, at, dt) {
    const { own } = foe;
    if (passes(at - dt, dt, POUNCE.dark)) own.goal = besideHim(w, foe);
    if (at >= POUNCE.dark && at < POUNCE.light && own.goal) {
      const left = flatGap(foe, own.goal);
      const way = headingTo(foe, own.goal);
      if (left > 0.2) [foe.vx, foe.vz] = [Math.sin(way) * POUNCE.runs, Math.cos(way) * POUNCE.runs];
      face(foe, left > 1.2 ? way : headingTo(foe, w.hero), dt, 0.3);
    }
    if (at >= POUNCE.light && at < POUNCE.light + 0.2) face(foe, headingTo(foe, w.hero), dt, 0.45);
    if (passes(at - dt, dt, POUNCE.light + 0.2)) {
      foe.heading = headingTo(foe, w.hero);
      layZone(w, foe, ahead(foe, POUNCE.long / 2), { kind: "sleeper-lane", hw: POUNCE.wide, hd: POUNCE.long / 2, turn: foe.heading, warn: POUNCE.lunges - at, lasts: POUNCE.arrives - POUNCE.lunges, damage: 0 });
    }
    if (passes(at - dt, dt, POUNCE.lunges)) blow(w, foe);
    if (at >= POUNCE.lunges && at < POUNCE.arrives) {
      const fast = POUNCE.long / (POUNCE.arrives - POUNCE.lunges);
      [foe.vx, foe.vz] = [Math.sin(foe.heading) * fast, Math.cos(foe.heading) * fast];
      if (!foe.struck && flatGap(foe, w.hero) < POUNCE.wide + 0.6 && Math.abs(w.hero.y - foe.y) < 1.6) foe.struck = hurt(w, POUNCE.damage, foe, 6);
    }
    // Without its splints it cannot stop itself, and slides.
    if (passes(at - dt, dt, POUNCE.arrives + 0.05) && piecesLeft(foe) < 2) daze(w, foe, POUNCE.trips);
  },
};
const scissor: Attack<SleeperOwn> = {
  seconds: SCISSOR.seconds, warn: SCISSOR.sweeps, near: 0, far: 5.5, weight: 1.3,
  step(w, foe, at, dt) {
    if (at < SCISSOR.sweeps - 0.3 || (at > SCISSOR.sweeps + 0.1 && at < SCISSOR.marks)) face(foe, headingTo(foe, w.hero), dt, 0.12);
    if (passes(at - dt, dt, 0.12)) layZone(w, foe, ahead(foe, SCISSOR.ahead), { kind: "sleeper-sweep", r: SCISSOR.reach - 0.6, warn: SCISSOR.sweeps - at, lasts: 0.14, damage: SCISSOR.damage, push: 4 });
    if (passes(at - dt, dt, SCISSOR.sweeps)) blow(w, foe, ahead(foe, SCISSOR.ahead));
    if (passes(at - dt, dt, SCISSOR.marks)) {
      foe.heading += Math.max(-0.7, Math.min(0.7, turnTo(foe.heading, headingTo(foe, w.hero))));
      layZone(w, foe, ahead(foe, SCISSOR.long / 2 + 0.4), { kind: "sleeper-lane", hw: SCISSOR.wide, hd: SCISSOR.long / 2, turn: foe.heading, warn: SCISSOR.thrusts - at, lasts: 0.16, damage: SCISSOR.pierces, push: 5 });
    }
    if (passes(at - dt, dt, SCISSOR.thrusts)) blow(w, foe, ahead(foe, 3));
  },
};
const lullaby: Attack<SleeperOwn> = {
  seconds: LULLABY.seconds, warn: LULLABY.sings, near: 4, far: 22, from: 1,
  step(w, foe, at, dt) {
    if (at < LULLABY.sings) face(foe, headingTo(foe, w.hero), dt, 0.1);
    if (!passes(at - dt, dt, LULLABY.sings)) return;
    blow(w, foe);
    if (sees(w, foe, w.hero) && hurt(w, LULLABY.damage, foe, 2) && !w.blanket) w.hero.bound = Math.max(w.hero.bound, LULLABY.binds);
  },
};
export const UNDER_ATTACKS = { pounce, scissor, lullaby } as const;

export const underPlan: BossPlan<SleeperOwn> = {
  attacks: UNDER_ATTACKS, keeps: 5, pause: [0.95, 0.72], falters: 340, hide: 0.45, turns: 0.1, pieces: SHOULDERS,
};
/** Whether a shoulder still holds, for the picture. */
export const holds = (foe: Foe<SleeperOwn>, side: "L" | "R"): boolean => hasPiece(foe, `shoulder${side}`);
