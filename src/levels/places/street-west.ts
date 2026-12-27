import { deal } from "../blows";
import { muzzleOf } from "../hits";
import { flatGap, hurt, moodOf, type Spot } from "../world";
import { isPast, isQuiet, rope, running, say, type Street, swings } from "./street-common";
import { inFrame, put, STREET } from "./street-plan";
import { CANS, COURT, DEEP, DISSOLVES, FALLS, FRONTS, HOISTS, HOUSE_PAILS, LANE, LIME_DOOR, VATS, west, WEST } from "./street-west-plan";
import { alongSpine, type White } from "./street-white";

/**
 * Behind the houses. First things are only fronts, and fall; then he takes something away himself, the lime from a door;
 * then, in the empty lot, he puts back what was rubbed out, and high up turpentine takes it from under whoever stands there.
 */

/** Where a shot has knocked lime off the back wall of the court: metres to the left, up, and seconds since. */
export interface Chip {
  side: number;
  high: number;
  t: number;
}
export interface WestOwn {
  /** Seconds since each front began to fall, or null while it stands. */
  falls: (number | null)[];
  chips: Chip[];
  /** Hits on the door since it was limed last, and seconds for which it has been free while a Blank is there. */
  hits: number;
  free: number;
  /** Who hangs from each hoist, and when an empty hook comes back. */
  hooks: { id: number | null; back: number }[];
  /** Which pails over the plan of the house hang, by their bolts: undefined before they come down, null once they are empty. */
  pails: (number | null | undefined)[];
  /** The cans of turpentine, and seconds since each was shot. */
  cans: { id: number | null; t: number | null }[];
}
export const freshWest = (): WestOwn => ({
  falls: FRONTS.map(() => null), chips: [], hits: 0, free: 0, hooks: HOISTS.map(() => ({ id: null, back: 0 })), pails: HOUSE_PAILS.map(() => undefined), cans: CANS.map(() => ({ id: null, t: null })),
});
/** Hits that free the door, and seconds for which a Blank lets it be free. */
export const LIME = { hits: 3, limes: 1.6 } as const;
/** How long a hook stays away, how near to its vat a cloth has to be, and what the dye does to it. */
export const DIP = { back: 5, reach: 3.4, points: 45, lies: 2.4 } as const;
const HOIST = 1.6;

/** Where the white may come while he is here. It never follows him past the rim of the dyers' yard: there is too much colour. */
const spine = (side: number, forth: number): number => alongSpine(west(side, forth), "west");
export const WEST_HOLDS: readonly (readonly [beat: string, far: number])[] = [
  ["taken", spine(5.5, -6)], ["fronts", spine(6, 17)], ["whitewash", spine(6, 19)], ["lime", spine(6, 19)], ["windows", spine(4, 41)],
];
/** The white comes after him through the door, or back into the street as he looks down on the square. */
export function turnWhite(w: Street): void {
  const { white } = w.own;
  white.sleeps = (isPast(w, "colours") && !isPast(w, "windows")) || (isPast(w, "nothing") && !isPast(w, "bell"));
  const line = isPast(w, "taken") && !isPast(w, "windows") ? "west" : "town";
  if ((white.line ?? "town") === line) return;
  Object.assign(white, { line, speed: 0, runs: false, gathers: null, front: line === "west" ? spine(5.5, -14) : alongSpine(put(STREET, 0, 46)) } satisfies Partial<White>);
}

// ---------- Fronts ----------

function stepFronts(w: Street, dt: number): void {
  const { own, hero } = w;
  const { falls } = own.west;
  const at = inFrame(WEST, hero);
  const inside = isPast(w, "taken") && hero.y < 1 && at.side > LANE.right - 0.5 && at.side < LANE.left + 0.5;
  FRONTS.forEach((front, i) => {
    const t = falls[i];
    const place = west(6, front.forth);
    if (t === null) {
      if (!inside || at.forth < front.forth - 1.4 || at.forth > 21) return;
      falls[i] = 0;
      say(w, "front-tilts", place);
      return;
    }
    if (t! >= FALLS.seconds) return;
    falls[i] = t! + dt;
    if (falls[i]! < FALLS.seconds) return;
    w.off.add(front.id);
    say(w, "front-falls", place);
    const under = inside && Math.abs(at.forth - front.forth) < front.half;
    const hole = Math.abs(at.side - 6 - front.hole) < FALLS.hole && Math.abs(at.forth - front.forth) < FALLS.hole;
    if (under && !hole) hurt(w, FALLS.damage, place, 0);
    else if (under) say(w, "front-misses", hero);
  });
}

// ---------- Lime ----------

/** Where his last shot goes through the wall at the back of the court. */
function chip(w: Street): Chip | null {
  const { hero } = w;
  const from = muzzleOf(hero);
  const muzzle = inFrame(WEST, { x: from[0], z: from[2] });
  if (muzzle.forth < COURT.from - 0.5 || muzzle.forth > COURT.to || muzzle.side < 0 || muzzle.side > 15) return null;
  const way = hero.yaw - WEST.turn;
  const far = (COURT.to - muzzle.forth) / Math.cos(way);
  if (Math.cos(way) < 0.1 || far > 30) return null;
  const [side, high] = [muzzle.side + Math.sin(way) * far, from[1] - Math.tan(hero.pitch) * far];
  return side > COURT.right && side < COURT.left && high > 0 && high < 4.6 ? { side, high, t: 0 } : null;
}
const isDoor = ({ side, high }: Chip): boolean => Math.abs(side - LIME_DOOR.side) < LIME_DOOR.half + 0.25 && high < 2.9;
function stepLime(w: Street, dt: number, shot: boolean): void {
  const { own } = w;
  const it = own.west;
  for (const one of it.chips) one.t += dt;
  if (!running(w, "whitewash") && !running(w, "lime")) return;
  const hit = shot ? chip(w) : null;
  if (hit) {
    it.chips.push(hit);
    if (it.chips.length > 40) it.chips.shift();
    say(w, "lime-falls", west(hit.side, COURT.to, hit.high));
    if (isDoor(hit)) it.hits++;
  }
  if (it.hits < LIME.hits) return void (it.free = 0);
  if (it.free === 0) say(w, "lime-door", west(LIME_DOOR.side, COURT.to, 1.2));
  it.free += dt;
  w.flags.add("vine");
  if (running(w, "whitewash")) return;
  const brush = w.foes.find(({ who, beat }) => who === "blank" && beat === "lime");
  if (isQuiet(w, "lime")) w.flags.add("freed");
  else if (it.free > LIME.limes && (brush || w.beats.lime!.queue.length > 0)) {
    // As often as it is free, fresh lime runs over it.
    [it.hits, it.free] = [0, 0];
    it.chips = it.chips.filter((one) => !isDoor(one));
    say(w, "limed", west(LIME_DOOR.side, COURT.to, 1.2));
  }
}

// ---------- The dyers' yard ----------

function stepHoists(w: Street): void {
  const { hooks } = w.own.west;
  if (!running(w, "vat")) {
    for (const hook of hooks) if (hook.id !== null) {
      w.bolts = w.bolts.filter(({ id }) => id !== hook.id);
      hook.id = null;
    }
    return;
  }
  hooks.forEach((hook, i) => {
    const vat = VATS[HOISTS[i]!.vat]!;
    const at = west(vat.side, vat.forth, DEEP + HOISTS[i]!.high);
    if (hook.id === null) {
      if (w.time < hook.back) return;
      hook.id = rope(w, at, at.y + HOIST, "hook");
      return;
    }
    if (swings(w, hook.id, at, i, at.y + HOIST)) return;
    [hook.id, hook.back] = [null, w.time + DIP.back];
    say(w, "hook-drops", { ...at, y: DEEP + 1 });
    for (const foe of w.foes) {
      if (foe.who !== "washing" || flatGap(foe, at) > DIP.reach || foe.mood === "rise" || foe.mood === "held") continue;
      deal(w, foe, "trap", { points: DIP.points });
      if (!w.foes.includes(foe)) continue;
      // A cloth lies in a heap only when it drops; without that it would just flinch.
      (foe.own as { drops: boolean }).drops = true;
      moodOf(foe, "stagger");
      foe.t = -DIP.lies;
      say(w, "dipped", foe);
    }
  });
}

// ---------- The house ----------

const HOUSE_BEATS = ["house", "house", "ceiling"] as const;
function stepHouse(w: Street): void {
  const { pails } = w.own.west;
  HOUSE_PAILS.forEach((pail, i) => {
    if (!running(w, HOUSE_BEATS[i]!)) return;
    if (pails[i] === undefined) {
      pails[i] = rope(w, pail, pail.y + 2.7);
      if (i !== 1) say(w, "buckets-hang", pail);
      return;
    }
    if (pails[i] === null || swings(w, pails[i]!, pail, i, pail.y + 2.7)) return;
    pails[i] = null;
    for (const id of pail.gives) w.off.delete(id);
    say(w, `house-${pail.says}`, pail);
    say(w, "splash", { ...pail, y: pail.y - 2.5 });
  });
  if (pails[0] === null && pails[1] === null) w.flags.add("house");
  if (running(w, "ceiling") && pails[2] === null && isQuiet(w, "ceiling")) w.flags.add("roofed");
}

// ---------- Turpentine ----------

function stepCans(w: Street, dt: number): void {
  const { cans } = w.own.west;
  const on = running(w, "turpentine");
  cans.forEach((can, i) => {
    const place = CANS[i]!;
    const at: Spot = west(place.side, place.forth, place.high);
    if (can.t !== null) {
      const was = can.t;
      can.t += dt;
      if (was < DISSOLVES && can.t >= DISSOLVES) {
        w.off.add(place.id);
        say(w, "dissolved", west(place.side, place.forth, 7));
      }
      return;
    }
    if (!on) {
      if (can.id !== null) w.bolts = w.bolts.filter(({ id }) => id !== can.id);
      can.id = null;
      return;
    }
    if (can.id === null) {
      can.id = rope(w, at, at.y + 2, "can");
      if (i === 0) say(w, "buckets-hang", at);
      return;
    }
    if (swings(w, can.id, at, i, at.y + 2)) return;
    [can.id, can.t] = [null, 0];
    say(w, "turpentine", west(place.side, place.forth, 7));
  });
}

export function stepWest(w: Street, dt: number, shot: boolean): void {
  stepFronts(w, dt);
  stepLime(w, dt, shot);
  stepHoists(w);
  stepHouse(w);
  stepCans(w, dt);
}
/** What has been done here before he began a later part. */
export function resumeWest(w: Street): void {
  const it = w.own.west;
  if (isPast(w, "fronts")) {
    it.falls = FRONTS.map(() => FALLS.seconds);
    for (const { id } of FRONTS) w.off.add(id);
  }
  if (isPast(w, "house")) for (const id of [...HOUSE_PAILS[0].gives, ...HOUSE_PAILS[1].gives]) w.off.delete(id);
  if (isPast(w, "ceiling")) for (const id of HOUSE_PAILS[2].gives) w.off.delete(id);
  it.pails = HOUSE_PAILS.map((_, i) => (isPast(w, HOUSE_BEATS[i]!) ? null : undefined));
}
