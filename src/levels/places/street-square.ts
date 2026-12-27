import { flatGap, type Foe, moodOf, passes, type Spot } from "../world";
import { isPast, rope, running, say, type Street, swings } from "./street-common";
import { PAVING, put, STREET, WIPED } from "./street-plan";

/**
 * The small square: twice wiped, twice painted. The second time it is bare canvas with a pencil line round everything, and
 * in it goes a Blank that nobody can see but by its steps, until paint has fallen on it.
 */
export interface SquareOwn {
  /** Pails over the canvas, by their bolts; when each comes down again. */
  pails: { id: number | null; back: number }[];
  /** The sweeper's paint: which pail it was, and seconds left. */
  worn: { from: number; left: number } | null;
  /** Metres that the sweeper has gone since its last step, and to which foot that was. */
  gait: { way: number; foot: 1 | -1 };
  /** Which warning of the sweeper has been drawn out already. */
  held: boolean;
  /** Seconds since he began to lay his bridge again, or null. */
  lays: number | null;
}
export const SWEEPER = {
  pails: ([[-6.4, 57.4], [6.6, 57.6], [7, 71], [-5.6, 71.6]] as const).map(([side, forth]) => ({ ...put(STREET, side, forth), y: 2.9 })),
  /** How near the paint has to fall to it, how long it wears it, and when a pail is full again. */
  reach: 2.6, wears: 8, back: 9,
  /** The share of a shot that it feels: bare, and painted. */
  bare: 0.65, painted: 1,
  /** Seconds by which its warning is longer than another Blank's: nobody can see its arm. */
  warns: 0.35,
  stride: 0.75,
} as const;
/** Seconds from one slab to the next. */
export const LAYS = { first: 1.2, each: 0.9 } as const;
export const freshSquare = (): SquareOwn => ({ pails: SWEEPER.pails.map(() => ({ id: null, back: 0 })), worn: null, gait: { way: 0, foot: 1 }, held: false, lays: null });
export const sweeperOf = (w: Street): Foe | undefined => w.foes.find(({ who, beat }) => who === "blank" && beat === "sweeper");
/** What of the square the white has wiped when he comes back. */
const THINGS = WIPED.filter(({ id }) => id === "fountain" || id === "kiosk" || id === "car-4");

export function stepSquare(w: Street, dt: number): void {
  const it = w.own.square;
  const on = running(w, "sweeper");
  it.pails.forEach((pail, i) => {
    const at = SWEEPER.pails[i]!;
    if (!on) {
      if (pail.id !== null) w.bolts = w.bolts.filter(({ id }) => id !== pail.id);
      pail.id = null;
      return;
    }
    if (pail.id === null) {
      if (w.time >= pail.back) pail.id = rope(w, at);
      return;
    }
    if (swings(w, pail.id, at, i)) return;
    [pail.id, pail.back] = [null, w.time + SWEEPER.back];
    say(w, "splash", { ...at, y: 0 });
    const foe = sweeperOf(w);
    if (foe && flatGap(foe, at) < SWEEPER.reach && foe.mood !== "held") wears(w, foe, i);
  });
  const foe = sweeperOf(w);
  if (foe) sweeps(w, foe, dt);
  else it.worn = null;
  lays(w, dt);
}
function wears(w: Street, foe: Foe, from: number): void {
  w.own.square.worn = { from, left: SWEEPER.wears };
  if (foe.mood !== "rise") moodOf(foe, "stagger");
  say(w, "sweeper-painted", foe);
}
function sweeps(w: Street, foe: Foe, dt: number): void {
  const it = w.own.square;
  if (it.worn && (it.worn.left -= dt) <= 0) {
    it.worn = null;
    say(w, "sweeper-bare", foe);
  }
  foe.guard = it.worn ? SWEEPER.painted : SWEEPER.bare;
  // Its steps stay on the canvas, and each is heard.
  it.gait.way += Math.hypot(foe.vx, foe.vz) * dt;
  if (it.gait.way > SWEEPER.stride && foe.mood !== "rise") {
    it.gait = { way: 0, foot: -it.gait.foot as 1 | -1 };
    say(w, it.gait.foot > 0 ? "step-left" : "step-right", foe);
  }
  // Its brush is held back a moment longer than others do: amber shows where it will strike before it does.
  if (foe.mood !== "windup") it.held = false;
  else if (!it.held) {
    it.held = true;
    foe.t -= SWEEPER.warns;
    say(w, "sweeper-warns", foe);
  }
}
/** The fountain runs with paint again, and slab after slab of the bridge comes back in the colours of his pails. */
function lays(w: Street, dt: number): void {
  const it = w.own.square;
  if (!running(w, "own")) return;
  const was = it.lays ?? 0;
  if (it.lays === null) say(w, "fountain-runs", put(STREET, 0, 65));
  it.lays = was + dt;
  PAVING.forEach(({ id, side, forth }, i) => {
    if (!passes(was, dt, LAYS.first + i * LAYS.each)) return;
    w.off.delete(id);
    say(w, "paved", put(STREET, side, forth));
  });
  if (it.lays > LAYS.first + PAVING.length * LAYS.each) w.flags.add("laid");
}
/** As he is led out of the square the things in it go; the fountain comes back once he paints. */
export function wipeSquare(w: Street): void {
  if (isPast(w, "fronts") && !isPast(w, "sweeper")) for (const one of THINGS) w.off.add(one.id!);
  if (isPast(w, "sweeper") && !isPast(w, "own")) w.off.delete("fountain");
}
export const atPail = (i: number): Spot => SWEEPER.pails[i]!;
