import { bring } from "../play";
import { clamp, flatGap, type Foe, type Spot } from "../world";
import { isPast, isQuiet, running, say, type Street } from "./street-common";
import { bleach, colour, isPale, touches } from "./street-pale";
import { inFrame } from "./street-plan";
import { BLUES, BUCKETS_WET, CROSSED, DESKS, DRAWS, FORGETS, HIGH, JAWS, PENCIL, PROVINCES, REGISTER, SCHOOL, school, SPONGE, WET_R } from "./street-school-plan";

/**
 * In the school it is he who is wiped: a sponge takes his colour, and blue paint gives it back (`street-pale.ts`). Then the
 * floor forgets itself, province after province, and the last way down is drawn before him and rubbed out behind him.
 */
export interface SchoolOwn {
  /** When each pail of blue is full again, and each sponge wet. */
  blues: number[];
  wets: number[];
  /** Names in the register that are rubbed out. */
  names: number;
  /** Which of the desks with teeth have opened. */
  jaws: boolean[];
  /** The Blank that wears his blue, and which strokes of a brush have been answered. */
  wearer: number | null;
  strokes: Set<number>;
  /** Seconds since the map began to forget. */
  forgets: number;
  pencil: { next: number; ready: number; drawn: (number | null)[]; doubts: number | null };
}
/** `wears` is the share of a shot that a Blank feels in his colour. */
export const SCHOOL_RULES = { again: 5, wears: 0.6, opens: [4.7, 7.6], atOnce: 2, lasts: 7.5 } as const;
export const freshSchool = (): SchoolOwn => ({
  blues: BLUES.map(() => 0), wets: BUCKETS_WET.map(() => 0), names: 0, jaws: JAWS.map(() => false), wearer: null, strokes: new Set(), forgets: 0, pencil: { next: 0, ready: 0, drawn: PENCIL.map(() => null), doubts: null },
});

/** Where the sponge is on its rail, and which way it goes. */
export function spongeAt(seconds: number): Spot & { side: number; way: 1 | -1 } {
  const { from, to, forth, seconds: long } = SPONGE;
  const turn = (seconds / long) * Math.PI * 2;
  const side = (from + to) / 2 - ((to - from) / 2) * Math.cos(turn);
  return { ...school(side, forth), side, way: Math.sin(turn) >= 0 ? 1 : -1 };
}
/** Whether he is in the school, where wet things take his colour. */
const isInside = (w: Street): boolean => isPast(w, "nothing") && !isPast(w, "bell");

function stepColours(w: Street): void {
  if (running(w, "sponge") && isQuiet(w, "sponge") && inFrame(SCHOOL, w.hero).forth > SPONGE.forth + 2) w.flags.add("sponge");
  const { pale, school: it } = w.own;
  const { hero } = w;
  if (!isInside(w)) {
    if (isPale(pale)) colour(w, pale);
    return;
  }
  const at = inFrame(SCHOOL, hero);
  const sponge = spongeAt(w.dream);
  if (hero.y < 1 && Math.abs(at.side - sponge.side) < SPONGE.hw + 0.25 && Math.abs(at.forth - SPONGE.forth) < SPONGE.hd + 0.25 && hero.dodging === null) bleach(w, pale, "sponge");
  BUCKETS_WET.forEach((one, i) => {
    if (w.time < it.wets[i]! || !touches(w, one, WET_R)) return;
    it.wets[i] = w.time + 1;
    say(w, "sponge-wets", one);
    bleach(w, pale, "sponge");
  });
  BLUES.forEach((one, i) => {
    if (!isPale(pale) || w.time < it.blues[i]! || flatGap(one, hero) > 1.25 || Math.abs(one.y - hero.y) > 1.2) return;
    it.blues[i] = w.time + SCHOOL_RULES.again;
    say(w, "blue-pours", one);
    colour(w, pale);
  });
  steals(w);
}
/** The stroke of a Blank takes his blue, and it puts it on. Whoever fells it gives it back. */
function steals(w: Street): void {
  const { pale, school: it } = w.own;
  for (const foe of w.foes) {
    if (foe.who !== "blank") continue;
    if (foe.mood !== "lunge" || !foe.struck) {
      it.strokes.delete(foe.id);
      continue;
    }
    if (it.strokes.has(foe.id)) continue;
    it.strokes.add(foe.id);
    if (!isPale(pale) && it.wearer === null) wears(w, foe);
    bleach(w, pale, "sponge");
  }
  if (it.wearer === null) return;
  if (w.foes.some(({ id }) => id === it.wearer)) {
    if (!isPale(pale)) doffs(w);
    return;
  }
  it.wearer = null;
  say(w, "blue-back", w.hero);
  colour(w, pale);
}
function wears(w: Street, foe: Foe): void {
  w.own.school.wearer = foe.id;
  foe.guard = SCHOOL_RULES.wears;
  say(w, "blue-stolen", foe);
}
/** His colour is his again, so it cannot be its. */
function doffs(w: Street): void {
  const foe = w.foes.find(({ id }) => id === w.own.school.wearer);
  if (foe) foe.guard = 1;
  w.own.school.wearer = null;
}

function stepNames(w: Street): void {
  const it = w.own.school;
  if (!running(w, "register")) return;
  const names = clamp(Math.floor((inFrame(SCHOOL, w.hero).forth / (REGISTER.to - 1)) * REGISTER.names), 0, REGISTER.names);
  if (names <= it.names) return;
  it.names = names;
  if (names % 3 === 0 || names === REGISTER.names) say(w, "name-goes", w.hero);
}

/** Teeth sleep in the desks. They smell colour, and for him who has none the lids stay shut. */
function stepDesks(w: Street): void {
  const { pale, school: it } = w.own;
  if (!running(w, "absent")) return;
  const { hero } = w;
  if (inFrame(SCHOOL, hero).forth > 43.8 && isQuiet(w, "absent")) return void w.flags.add("absent");
  if (isPale(pale) || w.foes.filter(({ beat }) => beat === "absent").length >= SCHOOL_RULES.atOnce) return;
  const [near, far] = SCHOOL_RULES.opens;
  const i = JAWS.findIndex((desk, k) => {
    const gap = flatGap(school(DESKS[desk]!.side, DESKS[desk]!.forth + 1.05), hero);
    return !it.jaws[k] && gap > near && gap < far;
  });
  if (i < 0) return;
  it.jaws[i] = true;
  const desk = DESKS[JAWS[i]!]!;
  const at = school(desk.side, desk.forth + 1.05);
  say(w, "desk-opens", school(desk.side, desk.forth, 0.8));
  bring(w, { who: "teeth", x: at.x, z: at.z }, "absent");
}

/** What a province does so many seconds after the map began to forget: how pale it is, 0..1, and whether it is gone. */
export function forgetOf(province: number, seconds: number): { pale: number; gone: boolean } {
  const { order, first, every, pales, gone } = FORGETS;
  const turn = (order as readonly number[]).indexOf(province);
  if (turn < 0 || seconds < first + turn * every) return { pale: 0, gone: false };
  const since = (seconds - first - turn * every) % (order.length * every);
  if (since < pales) return { pale: since / pales, gone: false };
  return since < pales + gone ? { pale: 1, gone: true } : { pale: clamp(1 - (since - pales - gone) / 0.6, 0, 1), gone: false };
}
function stepMap(w: Street, dt: number): void {
  const it = w.own.school;
  const on = running(w, "map");
  if (!on && it.forgets === 0) return;
  const was = it.forgets;
  it.forgets = on ? it.forgets + dt : 0;
  PROVINCES.forEach(({ id, side, forth }, i) => {
    const [before, now] = [forgetOf(i, was), forgetOf(i, it.forgets)];
    const at = school(side, forth, HIGH);
    if (now.pale > 0 && before.pale === 0 && !now.gone) say(w, "province-pales", at);
    if (now.gone === w.off.has(id)) return;
    if (now.gone) w.off.add(id);
    else w.off.delete(id);
    say(w, now.gone ? "province-gone" : "province-back", at);
  });
}

function stepPencil(w: Street, dt: number): void {
  const { pencil } = w.own.school;
  const { hero } = w;
  if (!running(w, "pencil")) return;
  const draws = (i: number): void => {
    w.off.delete(PENCIL[i]!.id);
    [pencil.drawn[i], pencil.next, pencil.ready] = [w.time, i + 1, w.time + DRAWS.each];
    say(w, "pencil-draws", PENCIL[i]!);
  };
  // Whoever has fallen stands on the roof again, and it begins anew.
  if (hero.on && hero.y > HIGH - 0.05 && pencil.next > 1 && w.off.has(PENCIL[0]!.id)) {
    for (const { id } of [...PENCIL, CROSSED]) w.off.add(id);
    Object.assign(pencil, { next: 0, ready: w.time + 0.6, drawn: PENCIL.map(() => null), doubts: null });
  }
  const next = PENCIL[pencil.next];
  if (pencil.doubts !== null) {
    pencil.doubts += dt;
    if (pencil.doubts > DRAWS.doubts) {
      pencil.doubts = null;
      w.off.add(CROSSED.id);
      say(w, "pencil-crosses", CROSSED);
      draws(2);
    }
  } else if (next && w.time >= pencil.ready && flatGap(next, hero) < DRAWS.ahead) {
    if (pencil.next === 2) {
      pencil.doubts = 0;
      w.off.delete(CROSSED.id);
      say(w, "pencil-draws", CROSSED);
    } else draws(pencil.next);
  }
  pencil.drawn.forEach((since, i) => {
    if (since === null || i === PENCIL.length - 1) return;
    const passed = i < pencil.next - 1 && flatGap(PENCIL[i]!, hero) > 5;
    if (!passed && w.time - since < SCHOOL_RULES.lasts) return;
    pencil.drawn[i] = null;
    w.off.add(PENCIL[i]!.id);
    say(w, "rubbed", PENCIL[i]!);
  });
}

export function stepSchool(w: Street, dt: number): void {
  stepNames(w);
  stepColours(w);
  stepDesks(w);
  stepMap(w, dt);
  stepPencil(w, dt);
}
export function resumeSchool(w: Street): void {
  const it = w.own.school;
  if (isPast(w, "register")) it.names = REGISTER.names;
  if (isPast(w, "absent")) it.jaws = JAWS.map(() => true);
}
