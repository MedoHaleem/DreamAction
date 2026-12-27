import type { Orders, V3 } from "../../arena/banisher";
import { SPELLS } from "../../arena/cards";
import { kindOf } from "../bars";
import { isAloft, weakOf } from "../hits";
import { eyeOf } from "../pilot";
import { clamp, flatGap, type Foe, headingTo, isClear, near, pathAt, STEP, turnTo, type World } from "../world";
import { pilotBarges } from "./bridge-barges";
import { pilotBed } from "./bridge-bed";
import { SPINE } from "./bridge-dock";
import { pilotGirders } from "./bridge-girders";
import { type BridgeOwn, GIRDER, HUB, isOpen, ofBeat, PART, WAVES } from "./bridge-plan";
import { isSheltered, lees } from "./bridge-river";
import { pilotHold } from "./bridge-ships";
import { pilotHall } from "./bridge-sluices";
import { pilotTower } from "./bridge-tower";
import { pilotTram } from "./bridge-tram";
import { at as metreOf } from "./bridge-way";

/** Help for the machine that plays the Storm Bridge, where walking on and fighting is not enough. */

const Z = HUB.z;
function walkTo(w: World, draft: Orders, at: { x: number; z: number }): Orders {
  if (flatGap(at, w.hero) < 0.25) return { ...draft, ahead: 0, right: 0 };
  const d = headingTo(w.hero, at) - draft.yaw;
  return { ...draft, ahead: Math.cos(d), right: -Math.sin(d), aim: false };
}
/** Turns to one of several, instead of to the nearest, and shoots once it is on it. */
function lookAt(w: World, draft: Orders, foe: Foe): Orders {
  const [x, y, z]: V3 = weakOf(w, foe);
  const { hero } = w;
  const shakes = Math.sin(w.time * 5.1) * 0.012;
  const [yaw, pitch] = [Math.atan2(x - hero.x, z - hero.z) + shakes, Math.atan2(hero.y + 1.65 - y, Math.hypot(x - hero.x, z - hero.z)) + shakes * 0.6];
  const off = turnTo(hero.yaw, yaw);
  const now = { yaw: hero.yaw + clamp(off, -5 * STEP, 5 * STEP), pitch: near(hero.pitch, pitch, 0.06) };
  const d = draft.yaw - now.yaw;
  return { ...draft, ...now, eye: eyeOf(w, now.yaw, now.pitch), fire: Math.abs(off) < 0.03 && Math.abs(pitch - now.pitch) < 0.03, ahead: draft.ahead * Math.cos(d) + draft.right * Math.sin(d), right: draft.right * Math.cos(d) - draft.ahead * Math.sin(d) };
}
export function pilot(w: World<BridgeOwn>, draft: Orders): Orders {
  const { hero, own } = w;
  if (!w.meet) for (const helps of [pilotBarges, pilotHold, pilotBed, pilotTower, pilotGirders, pilotTram, pilotHall]) {
    const orders = helps(w, draft);
    if (orders) return orders;
  }
  // It has seen the water draw back.
  if (own.wave.phase !== "calm" && hero.z > WAVES.from - 1 && hero.z < WAVES.to + 1 && w.part === PART.cars && !(own.wave.phase === "draw" && own.wave.t < 0.25)) {
    if (isSheltered(w, hero)) return { ...draft, ahead: 0, right: 0, dodge: false };
    const lee = lees().sort((a, b) => flatGap(a, hero) - flatGap(b, hero))[0]!;
    return walkTo(w, draft, lee);
  }
  // In the hut it stops by the stove and looks at what goes by outside.
  if (isOpen(w, "quiet") && !w.off.has("hut-door") && hero.x > 14.4) {
    const yaw = hero.yaw + clamp(turnTo(hero.yaw, own.hut > 3.4 ? Math.PI / 2 : own.hut > 1.4 ? 0.45 : 2.5), -2.2 * STEP, 2.2 * STEP);
    const at = { x: 16.6, z: Z - 0.35 };
    const d = headingTo(hero, at) - yaw;
    const goes = flatGap(at, hero) < 0.25 ? 0 : 0.45;
    return { ...draft, yaw, eye: eyeOf(w, yaw, hero.pitch), aim: false, fire: false, ahead: goes * Math.cos(d), right: -goes * Math.sin(d) };
  }
  // The crab lies behind a car: it goes and looks, instead of walking on.
  const crab = isOpen(w, "one-walks") ? ofBeat(w, "one-walks")[0] : undefined;
  if (crab && crab.mood !== "rise" && [eyeOf(w, hero.yaw, hero.pitch), [hero.x, hero.y + 1.15, hero.z] as V3].some((from) => !isClear(w, from, weakOf(w, crab))) && flatGap(crab, hero) > 4) {
    // Out of the gap between a car and the railing, or back along the road, until it sees it again.
    const on = crab.z < hero.z ? -3 : 3;
    const back = Math.abs(hero.x) > 3.2 ? { x: Math.sign(hero.x) * 4.6, z: hero.z + on } : pathAt(w.level, Math.max(metreOf("start", 50), w.s + on));
    return { ...walkTo(w, lookAt(w, draft, crab), back), fire: false, dodge: draft.dodge };
  }
  if (isOpen(w, "two-lamps") && own.pair.lit === null) {
    const rings = ofBeat(w, "two-lamps").find((foe) => foe.who === "phone" && isClear(w, [hero.x, hero.y + 1.5, hero.z], weakOf(w, foe)));
    if (rings) return lookAt(w, draft, rings);
  }
  if (isOpen(w, "two-lamps") && own.pair.lit !== null) {
    const dark = ofBeat(w, "two-lamps").find((foe) => foe.id !== own.pair.lit && !isAloft(foe));
    return dark ? lookAt(w, draft, dark) : { ...draft, fire: false };
  }
  // A star above the pier, and nobody left who would mind: up the girder, along it, and down again at its end.
  const star = w.level.gifts!.findIndex(({ y }) => y === GIRDER.y);
  const above = hero.y > GIRDER.y - 0.3 && hero.x > GIRDER.x0;
  if (w.part === PART.gap && !hero.leap && w.beats["two-lamps"]!.done !== null && (above || (!w.taken.has(star) && hero.lucidity < SPELLS.stars))) {
    const { up, down } = GIRDER;
    if (above) return walkTo(w, draft, !w.taken.has(star) && hero.lucidity < SPELLS.stars ? GIRDER.star : hero.z > down.from.z - 0.8 && hero.x > down.from.x + 0.5 ? { x: hero.x - 2, z: down.from.z } : { x: down.to.x, z: down.from.z });
    const way = headingTo(up.from, up.to);
    const [run, off] = [flatGap(up.from, hero), Math.abs(turnTo(headingTo(hero, up.from), way))];
    // A run-up in its direction.
    const start = { x: up.from.x - Math.sin(way) * 2, z: up.from.z - Math.cos(way) * 2 };
    return walkTo(w, draft, run < 2.6 && off < 0.35 && hero.vx * Math.sin(way) + hero.vz * Math.cos(way) > 0.5 ? up.to : flatGap(start, hero) < 0.5 ? up.to : start);
  }
  // Driven back into the hut it comes out again.
  if (isOpen(w, "under-water") && hero.x < 20.4) {
    const inside = hero.x < 19.6 && Math.abs(hero.z - Z) < 2.2;
    return { ...walkTo(w, draft, inside ? (Math.abs(hero.z - Z) > 0.5 ? { x: 18.4, z: Z } : { x: 23, z: Z }) : { x: 21, z: hero.z }), dodge: false };
  }
  if (isOpen(w, "under-water") && hero.x > 56) return draft.dodge ? draft : walkTo(w, draft, { x: 53.5, z: Z });
  // The water runs in from both walls: up onto the dry stone, or behind a bollard when that is nearer.
  const wash = w.zones.find((zone) => zone.kind === "leviathan-flood");
  if (wash && !draft.dodge && hero.on?.tag === "dock" && wash.t > 0.35) return walkTo(w, draft, { x: SPINE.x, z: clamp(hero.z, SPINE.z0 + 0.8, SPINE.z1 - 0.8) });
  if (wash && hero.on?.tag === "spine") return { ...draft, ahead: 0, right: 0, dodge: false };
  if (isOpen(w, "hammer") && !w.off.has("jam")) {
    const beast = ofBeat(w, "hammer")[0];
    const calm = { ...draft, fire: false, cast: null };
    if (draft.dodge || beast?.mood === "lunge") return calm;
    if (!beast) return walkTo(w, calm, { x: 62.5, z: Z });
    // When rounds do not help for long, it waits with its back to the gate.
    const patient = (w.time - w.beats.hammer!.begun!) % 30 < 18;
    if (hero.x > (patient ? 60 : 62) && (kindOf(beast).danger?.(beast) != null || beast.mood === "windup")) return { ...calm, ahead: 0, right: 0 };
    // In front of the gate, with the crab on the other side of him and far enough away to charge. When it has come too near he runs a round past it.
    const gap = flatGap(beast, hero);
    if (!patient) own.lures = true;
    else if (own.lures && gap < 5 && beast.x > 57) own.lures = false;
    else if (!own.lures && (beast.x < 57 || (hero.x < 54.5 && gap < 6))) own.lures = true;
    const side = beast.z > Z ? -1 : 1;
    return walkTo(w, calm, { x: own.lures ? 62.5 : 52.6, z: Z + side * (Math.abs(beast.x - hero.x) < 3 || !own.lures ? 4.6 : 1.5) });
  }
  return draft;
}
