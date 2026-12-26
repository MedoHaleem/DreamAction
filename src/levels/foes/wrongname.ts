import { isBetween } from "../bars";
import { bossDanger, bossDoing, bossMind, bossOwn, type BossPlan, bossTakes } from "../boss";
import { footing, isClear } from "../ground";
import { rowOf } from "../hits";
import { face } from "../minds";
import {
  ahead, blow, chance, clamp, flatGap, floorAt, type Foe, type FoeKind, headingTo, hurt, layZone, leadOn, lob, moodOf, passes, PLAIN, smooth, strikeUp, throwBolt, turnTo, type Volume, type World,
} from "../world";
import { DOSE, doseMind, dosePlan, type WrongOwn } from "./wrongname-dose";
import { shapes } from "./wrongname-shapes";

/**
 * The Wrong Name, the pharmacy's boss: a giant of medicine boxes with a bottle in its chest. When its first bar is empty
 * the boxes fall from it, and what stands up without them is the Unclaimed Dose (`wrongname-dose.ts`). The seconds and
 * metres below are the model's as well: `scripts/levels/creatures/wrongname-acts.ts` moves by the same numbers, so that a
 * blow hurts where and when it is seen.
 */

/** Both fists come down so far ahead, and a crack runs on from there. */
export const HAMMER = { seconds: 3.1, aims: 0.62, hits: 1.2, ahead: 2.4, reach: 1.5, crack: { from: 3, long: 8, wide: 0.62, fast: 15 } } as const;
/** The left arm goes round from its left to its right, then the right arm back; with each it takes a long step. */
export const SWAT = {
  seconds: 3.3, reach: 3.45, step: 1.5,
  blows: [{ from: 0.86, to: 1.1, side: 1 }, { from: 1.86, to: 2.1, side: -1 }],
  /** Radians from straight ahead at which a sweep begins and ends, on the side of the arm that does it. */
  begins: 2.15, ends: -1.25,
} as const;
/** One box out of each shoulder, and then, after a longer breath, the large one off its back with both hands. */
export const BOXES = {
  seconds: 4.4, flies: 0.95, weight: 9,
  throws: [{ at: 1.1, side: -1, ahead: 2.7, up: 3.55 }, { at: 1.95, side: 1, ahead: 2.7, up: 3.55 }, { at: 3.15, side: 0, ahead: 2.5, up: 4.3 }],
} as const;
/** It falls apart, lies there, pours eight metres on and bursts up again. */
export const COLLAPSE = { seconds: 5.5, falls: 0.5, lies: 1.35, glows: 1.45, pours: 2.05, gathers: 3.15, bursts: 3.6, stands: 4.1, far: 8, reach: 2.3 } as const;
export const RAIN = { seconds: 3.7, stamps: 1.2, stampReach: 2.5, first: 0.95, between: 0.14, places: 8, r: 1.15 } as const;
/**
 * Two strokes across the hall: with its right fist one at the height of a breast, with its left one from high on its left down
 * to the floor on its right. For `warns` seconds before each the floor shows where the line will begin to run.
 */
export const LABEL = { seconds: 4.7, strokes: [1.25, 2.85], takes: 0.32, warns: 0.75, long: 12, fast: 9, lasts: 1.7, from: 2.1, up: 1.15, high: 3.7, low: 0.15 } as const;
/** It comes down as a heap of boxes, stacks itself up, has its name struck out and lays its fist before the bottle. */
export const RISE = { seconds: 3.9, lies: 1.25, stacks: 1.45, lasts: 0.85, strikes: [2.72, 2.92, 3.1], covers: 3.62 } as const;
/** At the mark on its bar it holds still, swells and loses boxes: the bottle lies open meanwhile. */
export const CRACKS = { seconds: 2, bursts: 0.85 } as const;
/** Its bar is empty: it falls in on itself, and the boxes go where the floor goes. Not a second longer than until that gives way. */
export const BREAKS = { seconds: 3, implodes: 0.9, falls: 1.2, gone: 2.5 } as const;
/** How much faster it walks after the mark. */
const HASTE = [1, 1.35] as const;
/** Standing, it takes its fist away once in every round and looks whether the bottle is still there: a small opening. */
export const IDLE = { seconds: 5, looks: [1.2, 1.7, 2.45, 2.95] } as const;
export const looks = (t: number): number => {
  const [lifts, sees, turns, done] = IDLE.looks;
  return smooth(lifts, sees, t) * (1 - smooth(turns, done, t));
};
/** The share of the slanting stroke that hangs low enough to meet him, from its lower end. */
export const LOW_SHARE = (1.8 - LABEL.low) / (LABEL.high - LABEL.low);
const DAMAGE = { hammer: 20, crack: 14, swat: 16, box: 13, crate: 16, burst: 18, stamp: 12, rain: 14, line: 16 } as const;

/** Metres it has stepped forward by a second of the sweep. */
export const swatStep = (t: number): number => SWAT.blows.reduce((sum, { from, to }) => sum + SWAT.step * smooth(from - 0.16, to - 0.02, t), 0);
/** Where the arm of a sweep points then, in radians to its left; null before and after. */
export function swatAngle(t: number, index: 0 | 1): number | null {
  const { from, to, side } = SWAT.blows[index];
  if (t < from || t > to) return null;
  // It gathers speed and is fastest as it passes the middle.
  const k = (t - from) / (to - from);
  return side * (SWAT.begins + (SWAT.ends - SWAT.begins) * k ** 1.5);
}
/** Share of the eight metres that the heap has come by a second of the collapse. */
export const poured = (t: number): number => smooth(COLLAPSE.pours, COLLAPSE.gathers, t);

type Own = WrongOwn;

const speedOf = (of: (t: number) => number, at: number, dt: number): number => (of(at) - of(at - dt)) / Math.max(dt, 1e-4);
const forth = (foe: Foe, speed: number): void => void ([foe.vx, foe.vz] = [Math.sin(foe.heading) * speed, Math.cos(foe.heading) * speed]);
const level = (w: World, foe: Foe, most = 1.5): boolean => Math.abs(w.hero.y - foe.y) < most;

/** The way on which it can pour eight metres without a wall or an edge: the nearest to his. */
function wayFree(w: World, foe: Foe): number {
  const to = headingTo(foe, w.hero);
  const free = (heading: number, far: number): boolean => {
    const at = { x: foe.x + Math.sin(heading) * far, y: foe.y, z: foe.z + Math.cos(heading) * far };
    const wide = ([-1, 0, 1] as const).every((side) => isClear(w, [foe.x + Math.cos(heading) * side, foe.y + 0.7, foe.z - Math.sin(heading) * side], [at.x + Math.cos(heading) * side, foe.y + 0.7, at.z - Math.sin(heading) * side]));
    return wide && footing(w, at, 0.6) !== null && footing(w, { ...at, x: at.x + Math.sin(heading) * 1.4, z: at.z + Math.cos(heading) * 1.4 }, 0.6) !== null;
  };
  for (const far of [COLLAPSE.far, 5, 3]) for (let i = 0; i < 16; i++) {
    const heading = to + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.4;
    if (free(heading, far)) return heading;
  }
  return to;
}

function crack(w: World, foe: Foe, turn: number): void {
  const { hits, aims, crack: { from, long, wide, fast } } = HAMMER;
  for (let i = 0; i < long; i++) {
    const out = from + i + 0.5;
    const heading = foe.heading + turn;
    layZone(w, foe, { x: foe.x + Math.sin(heading) * out, y: foe.y, z: foe.z + Math.cos(heading) * out }, {
      kind: i === long - 1 ? "wrong-crack-end" : "wrong-crack", hw: wide, hd: 0.5, turn: heading, warn: hits - aims + (i + 1) / fast, lasts: 0.22, damage: DAMAGE.crack,
    });
  }
}

const plan: BossPlan<Own> = {
  keeps: 3.4, pause: [1.35, 1.1], falters: 320, hide: 0.65, turns: 0.05,
  changes: (_, { own }) => void ([own.cracks, own.wait] = [0, 0.7]),
  attacks: {
    hammer: {
      seconds: HAMMER.seconds, warn: HAMMER.hits, far: 10.5, weight: 1.2,
      step(w, foe, at, dt) {
        if (at < HAMMER.aims) face(foe, headingTo(foe, w.hero), dt, 0.09);
        if (passes(at - dt, dt, HAMMER.aims)) for (const turn of foe.own.phase > 0 ? [-0.42, 0, 0.42] : [0]) crack(w, foe, turn);
        if (!passes(at - dt, dt, HAMMER.hits)) return;
        const fists = ahead(foe, HAMMER.ahead);
        blow(w, foe, fists);
        if (flatGap(fists, w.hero) < HAMMER.reach && level(w, foe)) hurt(w, DAMAGE.hammer, foe, 7);
      },
    },
    swat: {
      seconds: SWAT.seconds, warn: SWAT.blows[0].from, far: 7.5, weight: 3,
      step(w, foe, at, dt) {
        const next = SWAT.blows.find(({ from }) => at < from);
        if (next && at < next.from - 0.2) face(foe, headingTo(foe, w.hero), dt, 0.08);
        forth(foe, speedOf(swatStep, at, dt));
        for (const i of [0, 1] as const) {
          if (passes(at - dt, dt, SWAT.blows[i].from)) {
            foe.struck = false;
            blow(w, foe, ahead(foe, 1.5));
          }
          const [was, now] = [swatAngle(at - dt, i), swatAngle(at, i)];
          if (was === null || now === null || foe.struck || !level(w, foe)) continue;
          const side = turnTo(foe.heading, headingTo(foe, w.hero));
          const met = side < Math.max(was, now) + 0.12 && side > Math.min(was, now) - 0.12;
          if (met && flatGap(foe, w.hero) < SWAT.reach) foe.struck = hurt(w, DAMAGE.swat, foe, 8);
        }
      },
    },
    boxes: {
      seconds: BOXES.seconds, warn: BOXES.throws[0].at, near: 5, weight: 1.1,
      step(w, foe, at, dt) {
        const next = BOXES.throws.find(({ at: when }) => at < when);
        if (next) face(foe, headingTo(foe, w.hero), dt, next.at - at < 0.12 ? 0 : 0.06);
        for (const [i, { at: when, side, ahead: out, up }] of BOXES.throws.entries()) {
          if (!passes(at - dt, dt, when)) continue;
          const large = side === 0;
          const from = ahead(foe, out, side * 0.75, up);
          const to = leadOn(w, BOXES.flies, i === 1 ? 0.75 : 0.45);
          const seconds = BOXES.flies * clamp(flatGap(from, to) / 9, 0.75, 1.25);
          throwBolt(w, foe, from, lob(from, { ...to, y: to.y + (large ? 0.7 : 0.55) }, seconds, BOXES.weight), {
            kind: large ? "wrong-crate" : "wrong-box", damage: large ? DAMAGE.crate : DAMAGE.box, r: large ? 0.6 : 0.42, weight: BOXES.weight, health: large ? 20 : 10, lasts: 3, push: large ? 6 : 3,
          });
        }
      },
    },
    collapse: {
      seconds: COLLAPSE.seconds, warn: COLLAPSE.bursts, near: 3, weight: 0.9,
      step(w, foe, at, dt) {
        const { own } = foe;
        if (passes(at - dt, dt, 0.02)) own.goal = { ...ahead({ ...foe, heading: wayFree(w, foe) }, COLLAPSE.far) };
        if (own.goal && at < COLLAPSE.lies) face(foe, headingTo(foe, own.goal), dt, 0.09);
        if (passes(at - dt, dt, COLLAPSE.falls + 0.35)) blow(w, foe);
        if (passes(at - dt, dt, COLLAPSE.glows)) {
          const spot = ahead(foe, COLLAPSE.far);
          own.goal = { ...spot, y: floorAt(w, spot) };
          layZone(w, foe, own.goal, { kind: "wrong-rise", r: COLLAPSE.reach, warn: COLLAPSE.bursts - COLLAPSE.glows, lasts: 0.18, damage: DAMAGE.burst, push: 8, tall: 3 });
        }
        if (at > COLLAPSE.pours && at < COLLAPSE.gathers) forth(foe, speedOf(poured, at, dt) * COLLAPSE.far);
        if (passes(at - dt, dt, COLLAPSE.bursts)) blow(w, foe);
        // Whoever hit the bottle in the heap often enough sees it falter as soon as it stands.
        if (at >= COLLAPSE.stands && own.sore >= plan.falters) falter(w, foe);
        else if (at > COLLAPSE.stands) face(foe, headingTo(foe, w.hero), dt, 0.05);
      },
    },
    rain: {
      seconds: RAIN.seconds, warn: RAIN.stamps, weight: 0.9,
      step(w, foe, at, dt) {
        if (passes(at - dt, dt, 0.4)) layZone(w, foe, foe, { kind: "wrong-stamp", r: RAIN.stampReach, warn: RAIN.stamps - 0.4, lasts: 0.12, damage: DAMAGE.stamp, push: 7 });
        if (!passes(at - dt, dt, RAIN.stamps)) return;
        blow(w, foe);
        // One where he will be, and the others about him, so that there is always a way between them.
        const middle = leadOn(w, RAIN.first, 0.5);
        const turn = chance(w) * Math.PI * 2;
        for (let i = 0; i < RAIN.places; i++) {
          const [round, out] = [turn + (i / (RAIN.places - 1)) * Math.PI * 2, i === 0 ? 0 : 2.9 + chance(w) * 2.4];
          const at_ = { x: middle.x + Math.sin(round) * out, y: w.hero.y, z: middle.z + Math.cos(round) * out };
          const under = footing(w, at_, 0.7);
          const spot = under ? { ...at_, y: under.y } : { ...middle, x: middle.x + (chance(w) - 0.5) * 3 };
          layZone(w, foe, spot, { kind: "wrong-rain", r: RAIN.r, warn: RAIN.first + i * RAIN.between, lasts: 0.14, damage: DAMAGE.rain, tall: 2.2 });
        }
      },
    },
    label: {
      seconds: LABEL.seconds, warn: LABEL.strokes[0], from: 1, near: 3, weight: 1.6,
      step(w, foe, at, dt) {
        if (at < LABEL.strokes[1] - LABEL.takes) face(foe, headingTo(foe, w.hero), dt, at < LABEL.strokes[0] - LABEL.takes || at > LABEL.strokes[0] + 0.4 ? 0.07 : 0);
        LABEL.strokes.forEach((when, i) => {
          if (!passes(at - dt, dt, when)) return;
          blow(w, foe, ahead(foe, LABEL.from));
          const speed = { vx: Math.sin(foe.heading) * LABEL.fast, vz: Math.cos(foe.heading) * LABEL.fast };
          const more = { hd: 0.3, turn: foe.heading, warn: 0, lasts: LABEL.lasts, damage: DAMAGE.line, tall: 2, push: 3, ...speed };
          if (i === 0) layZone(w, foe, ahead(foe, LABEL.from), { ...more, kind: "wrong-line", hw: LABEL.long / 2 });
          else {
            // Where the stroke hangs higher than he is tall, one walks under it.
            const half = (LABEL.long * LOW_SHARE) / 2;
            layZone(w, foe, ahead(foe, LABEL.from, half - LABEL.long / 2), { ...more, kind: "wrong-slant", hw: half });
          }
        });
      },
    },
  },
};

/** How far the bottle hangs to its left while it turns its chest: seconds and metres, as measured on the model. */
const ASIDE: Readonly<Record<string, readonly (readonly [second: number, left: number])[]>> = {
  swat: [[0, 0.1], [0.6, 0.3], [0.86, 0.3], [0.96, 0], [1.1, -0.3], [1.86, -0.3], [1.96, 0], [2.1, 0.3], [2.5, 0.25], [2.8, 0.1]],
  boxes: [[0, 0.1], [0.2, -0.1], [0.9, -0.2], [1, -0.1], [1.1, 0.2], [1.3, 0.2], [1.5, 0], [1.75, 0.2], [1.9, -0.1], [2, -0.2], [2.2, -0.2], [2.4, 0]],
  rain: [[0, 0.1], [0.3, -0.1], [0.75, 0.2], [1.05, 0.2], [1.2, 0]],
  label: [[0, 0.1], [0.25, -0.2], [0.4, 0], [0.8, 0.4], [1, 0.3], [1.2, -0.3], [1.4, -0.4], [1.7, -0.2], [2.4, 0.2], [2.7, 0], [2.8, -0.3], [3.1, -0.4], [3.7, -0.1], [4, 0]],
};
function aside({ attack, at }: Foe): number {
  const row = attack === null ? undefined : ASIDE[attack];
  if (!row) return 0;
  const i = row.findIndex(([second]) => second > at);
  if (i < 1) return row[row.length - 1]![1];
  const [[from, a], [to, b]] = [row[i - 1]!, row[i]!];
  return a + ((b - a) * (at - from)) / (to - from);
}

/** It falters: what it was about to do does not happen, except for boxes that are already falling. */
function lapse(w: World, foe: Foe): void {
  w.zones = w.zones.filter(({ by, t, warn, kind }) => by !== foe.id || t >= warn || (kind === "wrong-rain" && warn - t < 0.62));
}
function falter(w: World, foe: Foe<Own>): void {
  foe.own.sore = 0;
  strikeUp(w, foe, null);
  moodOf(foe, "stagger");
  lapse(w, foe);
}

const isDose = (foe: Foe<Own>): boolean => foe.own.form === 1 && !isBetween(foe);
const isIdle = (foe: Foe<Own>): boolean => foe.own.cracks === null && bossDoing(foe).act === "idle";
/** Acts that both forms have; those of the second one are called `dose-idle` and so on. */
const SHARED = ["idle", "walk", "stagger"];
/** Worn as it is by then, it does everything in its own way after the mark: the acts are called `hammer` and `hammer2`. */
const doing = (foe: Foe<Own>): ReturnType<typeof bossDoing> => {
  const { phase, stands, cracks } = foe.own;
  if (isBetween(foe) || foe.own.shows > 0) return bossDoing(foe);
  if (isDose(foe)) {
    const { act, t } = bossDoing(foe);
    return SHARED.includes(act) ? { act: `dose-${act}`, t } : { act, t };
  }
  const waits = cracks !== null && foe.mood === "stagger";
  const now = cracks !== null && !waits ? { act: "cracks", t: cracks } : bossDoing(foe);
  // Until it has broken it still looks as it did before.
  const worn = waits ? phase - 1 : phase;
  return { act: worn > 0 && now.act !== "rise" ? `${now.act}${worn + 1}` : now.act, t: now.act === "idle" ? stands : now.t };
};
const isHeap = (foe: Foe): boolean => foe.attack === "collapse" && foe.at > COLLAPSE.falls + 0.4 && foe.at < COLLAPSE.bursts;

/** Balls where the foil is, which is little, and the bottle that shines through it from all sides. */
function thin(foe: Foe<Own>, w: World): readonly Volume[] {
  const [up, out, low, high, ...thirds] = rowOf(w, foe);
  const tall = (high - low) / 3;
  return [...thirds.map((forward, i) => ({ ...ahead(foe, forward, 0, low + tall * (i + 0.5)), r: clamp(tall * 0.5, 0.36, 0.5) })), { ...ahead(foe, out, 0, up), r: DOSE.weakRadius, weak: true }];
}
/** Balls where the boxes are: the trunk by its measured thirds, and the shoulders. */
function volumes(foe: Foe<Own>, w: World): readonly Volume[] {
  const [up, out, low, high, ...thirds] = rowOf(w, foe);
  if (isDose(foe)) return thin(foe, w);
  const heap = isHeap(foe);
  const tall = (high - low) / 3;
  const list: Volume[] = thirds.map((forward, i) => ({ ...ahead(foe, forward, 0, low + tall * (i + 0.5)), r: heap ? 0.95 - i * 0.2 : clamp(tall * 0.62, 0.6, 0.95) }));
  if (!heap) for (const side of [-1, 1]) list.push({ ...ahead(foe, thirds[2]!, side * 1.1, low + tall * 2.35), r: 0.6 });
  const seen = Math.cos(turnTo(foe.heading, headingTo(foe, w.hero))) > 0.05;
  if (heap || seen) list.push({ ...ahead(foe, out, aside(foe), up), r: wrongname.tune.weakRadius, weak: true });
  return list;
}

export const wrongname: FoeKind = {
  tune: { ...PLAIN, radius: 1.3, weakRadius: 0.44, faces: 1, health: 1300, speed: 1.7, tall: 4.6, heavy: true, rise: RISE.seconds, stagger: 3, near: 9, reach: 3.4, damage: 20 },
  shapes,
  boss: {
    title: "The Wrong Name", marks: [0.5], ends: 4.6,
    bars: [{ title: "The Wrong Name", health: 1300, marks: [0.5] }, { title: "The Unclaimed Dose", health: DOSE.health, marks: [0.5], tune: DOSE, secret: true }],
    turned: (_, foe: Foe<Own>) => void Object.assign(foe.own, { goal: null, cracks: null, clock: 1.2, flicks: 0, due: false, legs: [], cut: 0 }),
  },
  starts: (_, foe, own) => void (foe.own = { ...bossOwn(own), goal: null, stands: 0, cracks: null, clock: 0, flicks: 0, due: false, legs: [], cut: 0 } satisfies Own),
  think(w, foe: Foe<Own>, dt) {
    const { own } = foe;
    // It turns to whoever made it falter, so that the bottle lies open to him.
    if (foe.mood === "stagger" && foe.t < 0.5) face(foe, headingTo(foe, w.hero), dt, 0.15);
    if (own.form === 1) return doseMind(w, foe, dt);
    if (foe.mood === "rise") face(foe, headingTo(foe, w.hero), dt, 0.05);
    if (isBetween(foe)) own.cracks = null;
    if (own.cracks !== null && foe.mood === "stagger") own.cracks = own.cracks < CRACKS.bursts ? 0 : null;
    else if (own.cracks !== null) {
      own.cracks = own.cracks + dt >= CRACKS.seconds ? null : own.cracks + dt;
      if (own.cracks !== null) {
        [foe.vx, foe.vz] = [0, 0];
        return face(foe, headingTo(foe, w.hero), dt, 0.04);
      }
    }
    bossMind(w, foe, dt, plan);
    if (foe.attack === null) [foe.vx, foe.vz] = [foe.vx * HASTE[own.phase]!, foe.vz * HASTE[own.phase]!];
    if (isIdle(foe)) own.stands = (own.stands + dt) % IDLE.seconds;
    else if (looks(own.stands) > 0) own.stands = IDLE.looks[3];
  },
  takes(w, foe: Foe<Own>, blown) {
    if (foe.own.form === 1) return bossTakes(w, foe, blown, dosePlan);
    // A heap cannot stagger, nor can it while it breaks: what the bottle takes then is kept until it stands.
    const lies = foe.attack === "collapse" && foe.at > COLLAPSE.falls && foe.at < COLLAPSE.stands;
    const was = foe.mood;
    const points = bossTakes(w, foe, blown, lies || foe.own.cracks !== null ? { ...plan, falters: Infinity } : plan);
    if (foe.mood === "stagger" && was !== "stagger") lapse(w, foe);
    return points;
  },
  doing,
  danger: (foe: Foe<Own>) => bossDanger(foe, foe.own.form === 1 ? dosePlan : plan),
  volumes,
};
