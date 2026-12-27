import { clamp, headingTo, type Orders, pathAt, STEP, turnTo } from "../world";
import { RUN, running, since, type Train, wasDone } from "./train-kit";
import { BRIDGES, CRANE, FRONT, HOLES } from "./train-line";
import { ARM, BOARDS, CARS, HALF, LANES, ROOF, SLIDES } from "./train-plan";
import { eta } from "./train-run";
import { mastAt } from "./train-twin";

const { sleeperFront, brake } = CARS;
const GOODS_PART = 8;
type Go = (x: number, z: number) => Orders;

/** On the dark train and its crane: down into a hole before a bridge comes, and over the jib between two masts. */
function beside(w: Train, draft: Orders, go: Go): Orders | null {
  const { hero } = w;
  const stands = { ...draft, ahead: 0, right: 0, dodge: false };
  const t = running(w, "bridges");
  if (t !== null && hero.y > ROOF - 1.4 && hero.z < FRONT.leaning[1] + 0.5) {
    const round = (t - BRIDGES.first - BRIDGES.warns) / BRIDGES.every;
    const left = (t < BRIDGES.first + BRIDGES.warns ? -round : 1 - (((round % 1) + 1) % 1)) * BRIDGES.every;
    const x = (HOLES.x[0] + HOLES.x[1]) / 2;
    const isDown = hero.y < ROOF - 0.7;
    if (isDown && (left < 3.4 || t < BRIDGES.first + BRIDGES.warns)) return stands;
    const leaves = left > 3.4 && t > BRIDGES.first + BRIDGES.warns;
    const next = HOLES.z.find((z) => z < hero.z + (leaves ? -1.7 : HOLES.half + 0.3));
    if (next !== undefined) return go(x - hero.x, next - hero.z);
  }
  if (running(w, "jib") !== null && hero.x < -7.7 && Math.abs(hero.z - CRANE.z) < 1.6 && mastAt(w, CRANE.z) < 1.3) return stands;
  return null;
}

/** What a person does here besides walking on and fighting: he leaves a red lane, steps between the rows, waits for the lamp, keeps off cracked boards. */
export function pilot(w: Train, draft: Orders): Orders {
  const { hero, own: o } = w;
  const go = (x: number, z: number): Orders => {
    const d = Math.atan2(x, z) - draft.yaw;
    return { ...draft, aim: false, dodge: false, ahead: Math.cos(d), right: -Math.sin(d) };
  };
  // From the platform it takes what stands in the van for luggage, as anybody would.
  if (w.part === 0 && !w.flags.has("aboard") && w.foes.length) {
    const next = pathAt(w.level, w.s + 3);
    return { ...go(next.x - hero.x, next.z - hero.z), fire: false };
  }
  const isCar = hero.x > -HALF;
  if (isCar && (hero.y > ROOF - 0.6 || running(w, "station") !== null)) {
    const red = o.arms.filter((arm) => !arm.high && arm.t > 0.3 && eta(w, arm, hero.z) > -0.05 && Math.abs(hero.x - LANES[arm.lane]!.x) < ARM.half + 0.3);
    if (red.length > 0 && (hero.z < sleeperFront[1] || hero.y < 1)) {
      const free = LANES.filter((_, i) => !o.arms.some((arm) => !arm.high && arm.lane === i && eta(w, arm, hero.z) > -0.05)).sort((a, b) => Math.abs(a.x - hero.x) - Math.abs(b.x - hero.x))[0];
      if (free) return go(Math.sign(free.x - hero.x), hero.y < 1 ? 0 : 0.5);
    }
    if (hero.z > sleeperFront[1] - 2 && hero.z < sleeperFront[1] && hero.on && running(w, "gap") !== null && !o.lined) return { ...draft, ahead: 0, right: 0, dodge: false };
    // On the van it waits as well, until the whole side of the roof lies before it.
    if (running(w, "gap") !== null && hero.z > brake[0] + 0.9 && hero.z < brake[1] && hero.on) return o.lands ? go(0.2 * (w.movers["brake van"]!.now.x - hero.x), 1) : { ...draft, ahead: 0, right: 0, dodge: false };
  }
  const row = w.zones.find(({ kind, z, hd = 0 }) => kind === "slide" && Math.abs(hero.z - z) < hd + 0.45);
  if (row) return go(0, hero.z >= row.z || (row.x === 0 && row.z < SLIDES.rows[1].z - 1) ? 1 : -1);
  // In the van it would look for its way on the platform, which is gone.
  if (w.part === 0 && w.flags.has("aboard") && wasDone(w, "luggage") && hero.z < 23) return Math.abs(hero.x) > 0.6 ? go(-Math.sign(hero.x), hero.z < 11.4 ? 0 : 0.4) : go(0, 1);
  // It stops at the open door, as anybody would: first at the heart if it needs one, then for the view.
  const river = running(w, "quiet");
  if (river !== null && hero.z > 151 && hero.z < 156) {
    const looks = river < RUN.quiet - 0.4;
    const turn = turnTo(hero.yaw, looks ? 1.15 : draft.yaw);
    const yaw = hero.yaw + clamp(turn, -2.6 * STEP, 2.6 * STEP);
    if (looks || Math.abs(turn) > 0.1) return { ...draft, yaw, pitch: 0.06, ahead: looks && hero.x < 2.7 ? 1 : 0, right: 0, aim: false, fire: false };
  }
  // The view was seen; now on, and not back to where it has been.
  if (w.part === GOODS_PART && (since(w, "quiet") ?? 0) > RUN.quiet && since(w, "uncoupled") === null) return go(-0.4 * hero.x, 1.5);
  // While nobody is to be seen it looks at the floor that falls, not at the door that is shut.
  if (running(w, "uncoupled") !== null && Math.cos(draft.yaw) > 0.2 && w.foes.every(({ z }) => z < hero.z) && hero.z > BOARDS.firm + 0.6) return { ...draft, yaw: hero.yaw + clamp(turnTo(hero.yaw, Math.PI), -4 * STEP, 4 * STEP), pitch: 0.1, ahead: 0, right: 0, aim: false, fire: false };
  // Behind a heap of coal it goes on looking for him, and does not turn its back on him.
  const theirs = beside(w, draft, go);
  if (theirs) return theirs;
  const stoker = w.foes.find(({ who }) => who === "stoker");
  if (stoker && Math.cos(draft.yaw - headingTo(hero, stoker)) < 0.6) {
    const yaw = hero.yaw + clamp(turnTo(hero.yaw, headingTo(hero, stoker)), -5 * STEP, 5 * STEP);
    const d = Math.atan2(-hero.x, stoker.z - hero.z) - yaw;
    return { ...draft, yaw, aim: false, fire: false, ahead: Math.cos(d), right: -Math.sin(d) };
  }
  // Nobody runs past the Stoker while he climbs out of the floor or breaks between forms.
  if (stoker && (stoker.mood === "rise" || stoker.mood === "rest")) return { ...draft, ahead: 0, right: 0, dodge: false };
  // Step sideways out of a scorching Form 2 tender engine-vent lane.
  const vent = w.zones.find(({ kind, x, hw = 0 }) => kind === "engine-vent" && Math.abs(hero.x - x) < hw + 0.35);
  if (vent) {
    const safe = LANES.filter(({ x }) => Math.abs(x - vent.x) > (vent.hw ?? 1.2)).sort((a, b) => Math.abs(a.x - hero.x) - Math.abs(b.x - hero.x))[0];
    if (safe) return go(Math.sign(safe.x - hero.x), 0);
  }
  if (running(w, "uncoupled") !== null && hero.z < Math.min(BOARDS.firm + 0.5, BOARDS.from + BOARDS.long * o.boards.cracked + 2.5)) return go(0, 1);
  return draft;
}
