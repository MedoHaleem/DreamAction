import type { Orders } from "../../arena/banisher";
import { into } from "../ground";
import { clamp, headingTo, pathAt, smooth, turnTo, type World } from "../world";
import { isDone, isOn } from "./stairwell-beat";
import { pilotWorks } from "./stairwell-behind-rules";
import { at, DEG, HANDS, LAST, MEET, off, RIDE, TURN, WHEELS, WINDOW, Y } from "./stairwell-plan";
import { bladeAt, ESCAPE, hasPlate, inTick, LOUVRE, swingAt, type Tower } from "./stairwell-rules";
import { pilotUnder } from "./stairwell-under-rules";
import { S } from "./stairwell-way";

/** The machine that plays the clock tower. */

/** Seconds for which it enjoys the view. */
const GAZE = 3.4;
/** It waits for the pendulum, rides on the rims, and dodges through the hands: all of it from what one sees. */
export function pilot(w: World<Tower>, draft: Orders): Orders {
  const { hero } = w;
  const { t } = w.own;
  const goes = (heading: number | null): Orders => (heading === null ? { ...draft, ahead: 0, right: 0, dodge: false } : { ...draft, ahead: Math.cos(heading - draft.yaw), right: -Math.sin(heading - draft.yaw), dodge: false, aim: false });
  if (hero.leap) return draft;
  // It has nothing left to do, and nobody runs into whatever falls or comes up.
  if (isDone(w, "toll")) return goes(null);
  const rises = w.foes.length > 0 && w.foes.every(({ mood }) => mood === "rise") ? w.foes.find((foe) => foe.who !== "cuckoo" && Math.hypot(foe.x - hero.x, foe.z - hero.z) < 6.5) : undefined;
  if (rises && !hero.on?.mover) {
    const to = headingTo(hero, rises);
    return { ...goes(Math.hypot(rises.x - hero.x, rises.z - hero.z) < 5 ? to + Math.PI : null), yaw: draft.yaw + clamp(turnTo(draft.yaw, to), -0.09, 0.09) };
  }
  // What there is to see, it looks at: down the shaft as it comes out, and out of the louvre.
  const looks = (heading: number, down: number, k: number): Pick<Orders, "yaw" | "pitch"> => ({ yaw: draft.yaw + turnTo(draft.yaw, heading) * k, pitch: draft.pitch + (down - draft.pitch) * k });
  if (isOn(w, "down") && w.s > 3.5) {
    const k = smooth(3.5, 5.5, w.s) * (1 - smooth(S.cuckoo - 1.6, S.cuckoo, w.s));
    // Its eyes follow the blade, as far as a head turns that wants to see its way as well.
    const blade = bladeAt(w.own.swing);
    const on = headingTo(hero, pathAt(w.level, w.s + 3));
    const down = Math.atan2(hero.y + 1.6 - blade.y, Math.hypot(blade.x - hero.x, blade.z - hero.z));
    const seen = looks(on + clamp(turnTo(on, headingTo(hero, blade)), -0.95, 0.95), clamp(down, 0.1, 0.62), k * 0.85);
    const to = headingTo(hero, pathAt(w.level, w.s + 2)) - seen.yaw;
    // Nobody runs past that.
    const slow = 1 - 0.38 * k;
    return { ...draft, ...seen, ahead: Math.cos(to) * slow, right: -Math.sin(to) * slow };
  }
  if (isOn(w, "quiet") && w.own.gazes === 0 && w.s > S.window - 5) return goes(headingTo(hero, LOUVRE));
  if (isOn(w, "quiet") && w.own.gazes > 0 && w.own.gazes < GAZE) {
    return { ...draft, ...looks((WINDOW.deg - 28) * DEG, 0.06, smooth(0, 0.7, w.own.gazes) * (1 - smooth(GAZE - 0.6, GAZE, w.own.gazes))), ahead: 0, right: 0 };
  }
  if (w.part >= 4) {
    const own = pilotWorks(w, w.own.works, draft, goes) ?? pilotUnder(w, w.own.under, draft, goes);
    if (own) return own;
  }
  // Where a wide place becomes a stair, it keeps away from the corner.
  const [r, deg] = [Math.hypot(hero.x, hero.z), Math.atan2(hero.x, hero.z) / DEG];
  if (w.foes.length === 0 && r < 9.7 && hero.on && !hero.on.mover && [S.broken - 0.5, S.clocks, S.gears - 1].some((s) => w.s > s - 4 && w.s < s + 0.5)) return goes(headingTo(hero, at(11, deg - 3, 0)));
  if (w.s > S.gap - 3.2 && w.s < S.gap + 0.6 && hero.y < Y.landing + 0.4 && hero.y > Y.landing - 0.4) {
    const edge = at(clamp(Math.hypot(hero.x, hero.z), 10.5, 13.5), TURN.gap[0], Y.landing);
    const far = Math.hypot(edge.x - hero.x, edge.z - hero.z);
    const free = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9].every((s) => swingAt(t + s) < 9.2);
    if (far < 1.7) return goes(free ? (TURN.gap[0] - 90) * DEG : far < 1.1 ? (TURN.gap[0] + 90) * DEG : null);
  }
  // Nobody loads anew after every shot at a wall full of clocks.
  if (isOn(w, "clocks") && hero.shots > 0 && w.bolts.length > 0) draft.reload = false;
  // While others are still to come it stays in the middle of the place, and not with its nose at the gate.
  const middle = isOn(w, "cuckoo") ? at(11.8, -26, Y.attic) : isOn(w, "clocks") ? at(12.4, -328, Y.gallery) : isOn(w, "chains") ? at(12, -372, Y.hanging) : isOn(w, "hands") || isOn(w, "toll") ? at(6, TURN.foot - 9, Y.dial) : null;
  if (middle && w.foes.length === 0 && w.zones.length === 0) {
    return { ...goes(Math.hypot(middle.x - hero.x, middle.z - hero.z) < 1 ? null : headingTo(hero, middle)), dodge: draft.dodge };
  }
  // The flights are not all there yet: it waits on the balcony.
  if (isDone(w, "overwound") && w.own.flights.at(-1)! < 1 && w.s > S.again - 1 && w.s < S.again + 6) return goes(null);
  // On the dial it does not fight with its back to the last gate.
  const gate = at(LAST.mid, TURN.grate, Y.dial);
  if (Math.abs(hero.y - Y.dial) < 0.5 && Math.hypot(gate.x - hero.x, gate.z - hero.z) < 4) return { ...goes(headingTo(hero, at(11, TURN.foot - 26, Y.dial))), dodge: draft.dodge };
  const { a, b } = WHEELS;
  if (w.part === 3 && w.s > S.stage - 1.5 && !isOn(w, "wheel") && !isDone(w, "wheel")) {
    const mover = hero.on?.mover;
    if (mover === undefined) {
      const board = off(a, MEET.on, RIDE);
      const lip = off(a, MEET.on, 5.3);
      const ready = [0, 0.2, 0.4, 0.6].every((s) => hasPlate("a", MEET.on, t + s, 9));
      if (Math.hypot(lip.x - hero.x, lip.z - hero.z) > 0.7 && Math.hypot(a.x - hero.x, a.z - hero.z) > 5.2) return goes(headingTo(hero, lip));
      return goes(ready ? headingTo(hero, board) : null);
    }
    const [wheel, which, meet] = mover === "wheel-a" ? [a, "a" as const, MEET.ab] : [b, "b" as const, MEET.bc];
    const from = off(wheel, meet, RIDE);
    const near = Math.hypot(from.x - hero.x, from.z - hero.z);
    if (near < 1.5 && !w.off.has(which === "a" ? "leap-ab" : "leap-bc")) return goes(near < 0.7 ? meet * DEG : headingTo(hero, from));
    // Otherwise it stands on the middle of the plate that carries it, and a little ahead.
    const local = into(w.movers[mover]!.now, hero);
    const deg = Math.atan2(local.x, local.z) / DEG;
    const base = which === "a" ? MEET.ab : MEET.ab + 180;
    const middle = base + Math.round((deg - base) / 90) * 90 + Math.sign(wheel.beat) * 12;
    const wish = off({ x: 0, y: 0, z: 0 }, middle, RIDE);
    const to = Math.atan2(wish.x - local.x, wish.z - local.z) + w.movers[mover]!.now.turn;
    return goes(Math.hypot(wish.x - local.x, wish.z - local.z) < 0.35 ? null : to);
  }
  // What hangs askew is stood on at the wall.
  if (hero.on?.tag === "board" && Math.hypot(hero.x, hero.z) < 8.6 + w.own.sag) return { ...goes(Math.atan2(hero.x, hero.z)), dodge: draft.dodge };
  // Out of the way of the big hand's next tick, whichever side is nearer, once it has seen the flash.
  const { tick } = w.own.hands;
  const big = w.movers["hand-minute"]!.now;
  if (tick !== null && tick > 0.35 && tick < ESCAPE.warn && inTick(big, hero, 0.5) && hero.dodging === null) {
    const beside = turnTo(big.turn, Math.atan2(hero.x, hero.z)) / DEG;
    return goes(Math.atan2(hero.x, hero.z) + (beside > ESCAPE.turns / 2 ? 1 : -1) * (Math.PI / 2));
  }
  if (w.part >= 12 && hero.dodging === null && hero.dodgeWait === 0 && hero.on) {
    for (const [name, way] of [["hand-minute", 1], ["hand-hour", -1]] as const) {
      const { now, was } = w.movers[name]!;
      const speed = Math.abs(turnTo(was.turn, now.turn)) * 60;
      if (speed < 0.05 || r > (name === "hand-minute" ? HANDS.minute.long : HANDS.hour.long) + 0.2) continue;
      const gap = turnTo(now.turn, Math.atan2(hero.x, hero.z)) * way * r - 0.5;
      // Now and then it sees them too late, as one does.
      if (gap < 0 || gap / (speed * r) > 0.11 || Math.floor(w.own.t / 3) % 5 === 0) continue;
      const against = [-Math.cos(now.turn) * way, Math.sin(now.turn) * way] as const;
      const right = (-Math.cos(draft.yaw) * against[0] + Math.sin(draft.yaw) * against[1]);
      const back = -Math.sin(draft.yaw) * against[0] - Math.cos(draft.yaw) * against[1];
      return { ...draft, dodge: true, ahead: 0, right: back > Math.abs(right) ? 0 : Math.sign(right) };
    }
  }
  return draft;
}
