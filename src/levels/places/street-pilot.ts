import { STEP } from "../../arena/banisher";
import { clamp, flatGap, headingTo, type Orders, pathAt, type Spot, turnTo } from "../world";
import { isPast, running, type Street } from "./street-common";
import { isPale } from "./street-pale";
import { inFrame, ROUND, TERRACE, TERRACE_LONG } from "./street-plan";
import { forgetOf } from "./street-school";
import { BLUES, HIGH, PROVINCES, RIVER, SCHOOL, school } from "./street-school-plan";
import { sweeperOf } from "./street-square";
import { CANS, COURT, FIRST, LIME_DOOR, SECOND, west, WEST } from "./street-west-plan";
import { clearOf } from "./street-white";
import { chalkAt, isBare } from "./street-yard";

/** The machine that plays the erased street. It knows what anybody sees: the white, lime, pale provinces, a sponge that comes, a pail of blue. */

const goes = (draft: Orders, way: number | null, much = 1): Orders => (way === null ? { ...draft, ahead: 0, right: 0 } : { ...draft, ahead: Math.cos(way - draft.yaw) * much, right: -Math.sin(way - draft.yaw) * much });
/** Turns to a thing on a wall as fast as a hand does, and shoots once it looks there. */
function shootsAt(w: Street, draft: Orders, at: Spot): Orders {
  const { hero } = w;
  const [yaw, far] = [headingTo(hero, at), flatGap(hero, at)];
  const pitch = Math.atan2(hero.y + 1.65 - at.y, far);
  const [off, down] = [turnTo(hero.yaw, yaw), pitch - hero.pitch];
  const [to, dip] = [hero.yaw + clamp(off, -5.5 * STEP, 5.5 * STEP), hero.pitch + clamp(down, -3.5 * STEP, 3.5 * STEP)];
  const flat = Math.cos(dip) * 2.6;
  return { ...draft, yaw: to, pitch: dip, ahead: 0, right: 0, fire: Math.abs(off) < 0.05 && Math.abs(down) < 0.05, reload: hero.shots === 0, eye: [hero.x - Math.sin(to) * flat, hero.y + 1.65 + Math.sin(dip) * 2.6, hero.z - Math.cos(to) * flat] };
}

/** It keeps out of the white, and on the round square also off its rim. */
function keepsClear(w: Street, draft: Orders): Orders {
  const { hero, own } = w;
  const after = (way: number, far: number): number => {
    const at = { x: hero.x + Math.sin(way) * far, z: hero.z + Math.cos(way) * far };
    return inFrame(TERRACE, at).forth > TERRACE_LONG + 0.2 && flatGap(at, ROUND) > ROUND.r ? -99 : clearOf(own.white, at);
  };
  const here = clearOf(own.white, hero);
  const moves = Math.hypot(draft.ahead, draft.right) > 0;
  const way = draft.yaw + Math.atan2(-draft.right, draft.ahead);
  if (here > 0.8 && (!moves || after(way, 1.4) > 0.3)) return draft;
  const free = [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1, Math.PI].map((turn) => way + turn).reduce((a, b) => (after(b, 1.4) > after(a, 1.4) + 0.2 ? b : a));
  return goes(draft, free);
}

/** On the leads: it goes on where chalk lies before its feet, and waits where none does. */
function onChalk(w: Street, draft: Orders): Orders {
  const { hero } = w;
  const at = (way: number, far: number): number => chalkAt(w, { x: hero.x + Math.sin(way) * far, y: hero.y, z: hero.z + Math.cos(way) * far });
  const way = headingTo(hero, pathAt(w.level, w.s + 1.4));
  const best = [0, 0.4, -0.4, 0.8, -0.8].map((turn) => way + turn).find((one) => at(one, 0.55) > 0.12 && at(one, 1) > -0.15);
  if (best !== undefined) return goes(draft, best);
  if (at(0, 0) > 0.4) return goes(draft, null);
  const back = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6).reduce((a, b) => (at(b, 0.5) > at(a, 0.5) ? b : a));
  return goes(draft, back, 0.7);
}

/** The river is safe: from a province that grows pale it goes there. */
function onRiver(w: Street, draft: Orders): Orders {
  const { hero } = w;
  const at = inFrame(SCHOOL, hero);
  const i = PROVINCES.findIndex(({ side, forth, half }) => Math.abs(at.side - side) < half + 0.3 && Math.abs(at.forth - forth) < half + 0.3);
  const now = i < 0 ? null : forgetOf(i, w.own.school.forgets);
  if (!now || (now.pale < 0.25 && !now.gone) || hero.on?.tag === "river") return draft;
  let [best, least] = [school(RIVER[1][0], RIVER[1][1]), Infinity];
  for (let leg = 1; leg < RIVER.length; leg++) for (let k = 0; k <= 1; k += 0.1) {
    const [a, b] = [RIVER[leg - 1]!, RIVER[leg]!];
    const spot = school(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k);
    if (flatGap(spot, hero) < least) [best, least] = [spot, flatGap(spot, hero)];
  }
  return goes(draft, headingTo(hero, best));
}

export function pilot(w: Street, draft: Orders): Orders {
  const { hero, own } = w;
  if (hero.leap) return draft;
  if (isBare(w) && hero.y < 0.2 && inFrame(TERRACE, hero).forth < 0) return onChalk(w, draft);
  // Lime: it shoots where the vine leads, once nobody disturbs it.
  const court = inFrame(WEST, hero);
  if ((running(w, "whitewash") || running(w, "lime")) && w.foes.every(({ mood }) => mood === "rise") && own.west.hits < 3) {
    if (court.forth < COURT.from + 3 || court.forth > COURT.to - 3.5) return goes(draft, headingTo(hero, west(6, COURT.from + 6)));
    return shootsAt(w, draft, west(LIME_DOOR.side, COURT.to, 1.3));
  }
  // Under the floor that came back there is no way up: the stair begins outside.
  if (hero.y < 1 && isPast(w, "house") && !isPast(w, "windows") && court.side < -22 && court.forth > 31 && court.forth < 47.5 && hero.on?.id !== "house-stair") {
    const foot = Math.abs(court.side + 36) < 2.4 ? west(-33, 47.6) : west(-36, 48.6);
    return goes(draft, headingTo(hero, court.forth < 46.5 ? west(-32.6, 48) : foot));
  }
  // Whoever has backed down the stair again goes up it.
  if (isPast(w, "ceiling") && !isPast(w, "windows") && hero.y > FIRST - 0.3 && hero.y < SECOND - 0.2 && court.forth > 30.9 && !w.foes.some(({ y, mood }) => Math.abs(y - hero.y) < 2 && mood !== "rise")) {
    const { side, forth } = court;
    const climbs = hero.on?.id === "house-stair-2" || (Math.abs(side + 24) < 1.1 && forth < 35.2);
    // From below the stair it first comes out beside it.
    const to = climbs ? west(-24, 44) : forth > 34.4 && side > -26.6 ? west(-27.4, forth) : forth > 33.6 ? west(side, 32.8) : west(-24, 33);
    return goes(draft, headingTo(hero, to));
  }
  // Off a piece of floor that is about to go.
  const can = hero.y > SECOND - 1 ? CANS.findIndex(({ side, forth, hw, hd }, i) => own.west.cans[i]!.t !== null && Math.abs(court.side - side) < hw + 0.3 && Math.abs(court.forth - forth) < hd + 0.3) : -1;
  if (can >= 0) return goes(draft, headingTo(hero, west(-30, court.forth)));
  // Nobody shoots at what he cannot see.
  const sweeper = sweeperOf(w);
  if (sweeper && !own.square.worn && sweeper.mood !== "windup" && sweeper.mood !== "lunge" && flatGap(sweeper, hero) > 8 && w.foes.length === 1) draft = { ...draft, fire: false };
  if (!isPast(w, "nothing") || isPast(w, "bell")) return keepsClear(w, draft);
  if (running(w, "map") && hero.y > HIGH - 0.5) return onRiver(w, draft);
  // From the class room nobody sees the Kites: it goes out by the middle of the door.
  if (running(w, "strings")) {
    const { side, forth } = inFrame(SCHOOL, hero);
    if (side < 34.8) return goes(draft, headingTo(hero, side > 33.4 || Math.abs(forth - 29) < 1 ? school(37, 29) : school(30.4, 29)));
  }
  // Without colour in a fight it looks for blue.
  if (isPale(own.pale) && w.foes.length > 0) {
    const blue = BLUES.filter((one, i) => w.time >= own.school.blues[i]! && Math.abs(one.y - hero.y) < 1 && flatGap(one, hero) < 15).sort((a, b) => flatGap(a, hero) - flatGap(b, hero))[0];
    if (blue) return { ...goes(draft, headingTo(hero, blue)), aim: false };
  }
  return draft;
}
