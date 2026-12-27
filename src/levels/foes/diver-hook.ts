import { castRay, type Floor, footing, into, isThere, outOf, poseOf, type Wall } from "../ground";
import { floorAt, type Foe, isSafe, smooth, type Spot, type V3, type World } from "../world";

/** The Diver's hook on its rope: how it flies, what it catches on, and how it comes home. All numbers of him are here, because his body and his effects go by them too. */
export const DIVER = {
  /** The hook goes round over his head for so long; he turns after the banisher until `aims`, and leads him by a `lead` of the way that he runs. */
  swing: { lasts: 1.15, aims: 0.86, lead: 0.95 },
  /** `leaves`: the second of the throw at which it leaves his hand, `from`: where, in his own metres. */
  throw: { leaves: 0.13, from: { ahead: 0.8, up: 1.78 }, speed: 15, rope: 12.5, r: 0.36, bite: 3 },
  /**
   * The rope is slack for `slack` seconds and then he pulls, hand over hand, once in `every`. Within `loose` a dive aside or away tears the hook
   * out; later it sits fast. `keeps` is the share of his own speed that is left to the banisher.
   */
  haul: { slack: 0.4, every: 0.64, speed: 5.2, loose: 1.1, most: 4.2, keeps: 0.2, arrives: 1.5, balks: 0.8 },
  /** In a wall it sits for so long, and then it `tears` loose. */
  stuck: { lasts: 2.1, tears: 1.86 },
  /** The rope comes home after a miss. */
  reel: { lasts: 1.45, home: 1.15 },
  fist: { raise: 0.85, lasts: 0.5, hits: 0.17, reach: 1.8, half: 0.62, damage: 12, push: 5.5 },
  rests: 1.2, broken: 2.2,
} as const;
const { throw: THROW, haul: HAUL } = DIVER;

export interface Hook extends Spot {
  was: Spot;
  /** `flies` out, `holds` the banisher, `sticks` in something that does not move, or comes `home`. */
  as: "flies" | "holds" | "sticks" | "home";
  way: V3;
  /** Metres it has flown. */
  far: number;
  /** On its way home: where that began, how long it takes, and whether it is dragged over the floor. */
  from: Spot;
  t: number;
  lasts: number;
  drags: boolean;
  /** What it sits in, and where on it. */
  in: { what: Floor | Wall; at: Spot } | null;
}

/** Where it is let go, for one who looks along his heading. */
export const handOf = ({ x, y, z, heading }: Pick<Foe, "x" | "y" | "z" | "heading">): Spot => ({
  x: x + Math.sin(heading) * THROW.from.ahead, y: y + THROW.from.up, z: z + Math.cos(heading) * THROW.from.ahead,
});
/** Its way through the air: along his heading, and down by as much as he has aimed. */
export const wayOf = (heading: number, pitch: number): V3 => [Math.sin(heading) * Math.cos(pitch), Math.sin(pitch), Math.cos(heading) * Math.cos(pitch)];

/** What stands in its way within so many metres. It has three prongs, so that a post beside the middle catches it as well, and so does a rail that one can see through. */
export function meets(w: World, from: Spot, way: V3, range: number): { far: number; what: Floor | Wall | null } {
  const flat = Math.hypot(way[0], way[2]) || 1;
  const [rx, rz] = [way[2] / flat, -way[0] / flat];
  const best = castRay(w, [from.x, from.y, from.z], way, range, { solid: true });
  for (const side of [-0.16, 0.16]) {
    const one = castRay(w, [from.x + rx * side, from.y, from.z + rz * side], way, best.far, { solid: true, floors: false });
    if (one.what) Object.assign(best, one);
  }
  return best;
}

export const thrown = (from: Spot, way: V3): Hook => ({ x: from.x, y: from.y, z: from.z, was: { ...from }, as: "flies", way, far: 0, from: { ...from }, t: 0, lasts: 0, drags: false, in: null });

/** Turns it round. What is dragged takes its time over the floor. */
export function comesHome(hook: Hook, lasts: number, drags: boolean): void {
  Object.assign(hook, { as: "home", from: { x: hook.x, y: hook.y, z: hook.z }, t: 0, lasts, drags, in: null });
}

/** One step of its flight. What it has met in it, `air` when the rope is at its end, or null. */
export function flies(w: World, hook: Hook, dt: number): "him" | "wall" | "floor" | "air" | null {
  const { hero } = w;
  const step = Math.min(THROW.speed * dt, THROW.rope - hook.far);
  const { far, what } = meets(w, hook, hook.way, step + 0.1);
  const goes = what ? Math.min(step, Math.max(0, far - 0.06)) : step;
  // Past him within this step?
  const [dx, dz] = [hero.x - hook.x, hero.z - hook.z];
  const flat = Math.hypot(hook.way[0], hook.way[2]) || 1;
  const along = Math.min(goes, Math.max(0, (dx * hook.way[0] + dz * hook.way[2]) / flat));
  const [px, py, pz] = [hook.x + hook.way[0] * along, hook.y + hook.way[1] * along, hook.z + hook.way[2] * along];
  if (Math.hypot(hero.x - px, hero.z - pz) < THROW.r + 0.3 && py > hero.y && py < hero.y + 2 && !isSafe(hero)) return "him";
  [hook.x, hook.y, hook.z] = [hook.x + hook.way[0] * goes, hook.y + hook.way[1] * goes, hook.z + hook.way[2] * goes];
  hook.far += goes;
  if (what && far <= step + 0.1) {
    if (!("low" in what)) return "floor";
    hook.in = { what, at: into(poseOf(w, what.mover), hook) };
    return "wall";
  }
  return hook.far >= THROW.rope - 1e-6 ? "air" : null;
}

/** It sits in what it has caught, wherever that goes. False when that is no longer there. */
export function sits(w: World, hook: Hook): boolean {
  if (!hook.in || !isThere(w, hook.in.what)) return false;
  Object.assign(hook, outOf(poseOf(w, hook.in.what.mover), hook.in.at));
  return true;
}

/** One step of its way home. True once he has it. */
export function goesHome(w: World, foe: Foe, hook: Hook, dt: number): boolean {
  hook.t += dt;
  const k = Math.min(1, hook.t / hook.lasts);
  const hand = handOf(foe);
  const share = hook.drags ? smooth(0.12, 1, k) : k * k;
  const straight = hook.from.y + (hand.y - 0.6 - hook.from.y) * share;
  const low = floorAt(w, { x: hook.x, y: foe.y + 0.3, z: hook.z }) + 0.09;
  const down = hook.drags ? smooth(0, 0.22, k) * (1 - smooth(0.8, 1, k)) : 0;
  Object.assign(hook, { x: hook.from.x + (hand.x - hook.from.x) * share, y: straight + (low - straight) * down, z: hook.from.z + (hand.z - hook.from.z) * share });
  return k >= 1;
}

/** How hard he pulls at a second of the haul, 0 to 1: the same for his arms, the rope and whoever hangs on it. */
export function tug(t: number): number {
  if (t < HAUL.slack) return 0;
  const k = ((t - HAUL.slack) / HAUL.every) % 1;
  return k < 0.72 ? Math.sin((k / 0.72) * Math.PI) ** 1.4 : 0;
}

/** Whether there is ground before him on his way to the Diver, no lower than a step: he is never pulled over an edge. */
export function hasGround(w: World, to: { x: number; z: number }): boolean {
  const { hero } = w;
  const gap = Math.hypot(to.x - hero.x, to.z - hero.z) || 1;
  return [0.3, 0.6, 0.9].every((far) => {
    const under = footing(w, { x: hero.x + ((to.x - hero.x) / gap) * far, y: hero.y, z: hero.z + ((to.z - hero.z) / gap) * far }, 0.6);
    return under !== null && under.y > hero.y - 0.6;
  });
}
