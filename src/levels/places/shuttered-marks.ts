import { isAloft } from "../hits";
import { type Bolt, clamp, flatGap, type Foe, headingTo, inZone, type Orders, type Spot, STEP, turnTo, type World } from "../world";

/** What the rules of all three nights have in common: marks to shoot at, whether a beat is on, and how the machine walks and aims. */

/** Something amber to shoot at: its bolt while it is there, and the seconds since it broke. */
export interface Mark {
  bolt: number | null;
  gone: number | null;
}
export const mark = (): Mark => ({ bolt: null, gone: null });

export const own = (w: World, what: string, { x, y, z }: Spot, loud = 1): void => void w.events.push({ kind: "own", what, x, y, z, loud });
export const isDone = (w: World, beat: string): boolean => w.beats[beat]!.done !== null;
export const isOn = (w: World, beat: string): boolean => w.beats[beat]!.begun !== null && !isDone(w, beat);

/** Puts up a mark, and notes when it has been shot. The answer says whether that was now. */
export function hangs(w: World, one: Mark, at: Spot, kind: string, health: number, r: number, dt: number): boolean {
  if (one.gone !== null) {
    one.gone += dt;
    return false;
  }
  if (one.bolt === null) {
    const bolt: Bolt = { id: w.ids++, kind, by: -1, x: at.x, y: at.y, z: at.z, was: { x: at.x, y: at.y, z: at.z }, vx: 0, vy: 0, vz: 0, r, damage: 0, t: 0, lasts: Infinity, weight: 0, homes: 0, health, leaves: null, ghost: true, push: 0 };
    w.bolts.push(bolt);
    one.bolt = bolt.id;
    return false;
  }
  if (w.bolts.some(({ id }) => id === one.bolt)) return false;
  Object.assign(one, { bolt: null, gone: 0 });
  own(w, `${kind}-breaks`, at);
  return true;
}
/** Takes marks away that nobody has shot: they can be put up again. */
export function takesDown(w: World, list: readonly Mark[]): void {
  if (!list.some(({ bolt }) => bolt !== null)) return;
  w.bolts = w.bolts.filter(({ id }) => !list.some(({ bolt }) => bolt === id));
  for (const one of list) one.bolt = null;
}

/** Pushes it that way at so many metres a second, for as long as it is called in every step. */
export function tug(foe: Foe, way: number, speed: number): void {
  const [sin, cos] = [Math.sin(way), Math.cos(way)];
  if (foe.kx * sin + foe.kz * cos < speed) [foe.kx, foe.kz] = [sin * speed, cos * speed];
}

// ---------- How the machine goes about it ----------

/** It looks at a place, as fast as it can turn, and shoots once it does; it goes on walking the way it meant to. */
export function aimed({ hero }: World, draft: Orders, at: Spot): Orders {
  const [yaw, pitch] = [headingTo(hero, at), Math.atan2(hero.y + 1.65 - at.y, Math.hypot(at.x - hero.x, at.z - hero.z))];
  const [now, up] = [hero.yaw + clamp(turnTo(hero.yaw, yaw), -5.5 * STEP, 5.5 * STEP), hero.pitch + clamp(pitch - hero.pitch, -3.5 * STEP, 3.5 * STEP)];
  const way = draft.yaw + Math.atan2(-draft.right, draft.ahead);
  return {
    ...draft, yaw: now, pitch: up, eye: [hero.x - Math.sin(now) * Math.cos(up) * 2.6, hero.y + 1.65 + Math.sin(up) * 2.6, hero.z - Math.cos(now) * Math.cos(up) * 2.6],
    ...((draft.ahead || draft.right) && { ahead: Math.cos(way - now), right: -Math.sin(way - now) }), fire: Math.hypot(turnTo(now, yaw), up - pitch) < 0.03,
  };
}
export function walks(w: World, draft: Orders, to: { x: number; z: number }): Orders {
  if (draft.dodge || w.zones.some((zone) => zone.damage > 0 && inZone(zone, w.hero, 0.6))) return draft;
  const d = headingTo(w.hero, to) - draft.yaw;
  return flatGap(w.hero, to) < 0.5 ? { ...draft, ahead: 0, right: 0 } : { ...draft, ahead: Math.cos(d), right: -Math.sin(d), aim: false };
}
export const stands = (draft: Orders): Orders => ({ ...draft, ahead: 0, right: 0 });
/** Whether something presses him so hard that nobody would mind a mark on a wall. */
export const isPressed = (w: World): boolean => w.foes.some((foe) => !isAloft(foe) && flatGap(foe, w.hero) < 4 && Math.abs(foe.y - w.hero.y) < 3);
