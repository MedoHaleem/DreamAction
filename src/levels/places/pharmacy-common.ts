import { eyeOf } from "../pilot";
import { type Arrival, type Beat, clamp, type Floor, flatGap, type Gift, headingTo, type Leap, type Orders, type Pose, type Spot, turnTo, type Wall, type WallBox, type World } from "../world";

/** What the stretches of the Endless Pharmacy have in common: how they are told, their walls, and the amber things that he shoots. */

/** One stretch: what stands there, what happens there, and what it keeps in mind. */
export interface Section<Own> {
  floors: readonly Floor[];
  walls: readonly Wall[];
  movers: Readonly<Record<string, Pose>>;
  off?: readonly string[];
  leaps?: readonly Leap[];
  gifts: readonly Gift[];
  beats: readonly Beat[];
  create(w: World): Own;
  step(w: World, own: Own, dt: number): void;
  /** What a person would do here, or null where walking on and fighting is enough. */
  pilot(w: World, own: Own, orders: Orders): Orders | null;
}

export const says = (w: World, what: string, at: { x: number; y?: number; z: number }, loud?: number): void =>
  void w.events.push({ kind: "own", what, x: at.x, y: at.y ?? w.hero.y, z: at.z, ...(loud === undefined ? {} : { loud }) });
export const isDone = (w: World, beat: string): boolean => w.beats[beat]!.done !== null;
export const isOn = (w: World, beat: string): boolean => w.beats[beat]!.begun !== null && w.beats[beat]!.done === null;
export const hasBegun = (w: World, beat: string): boolean => w.beats[beat]!.begun !== null;
export const set = (w: World, name: string, x: number, y: number, z: number, turn = 0): void => void Object.assign(w.movers[name]!.now, { x, y, z, turn });
export const those = (w: World, beat: string) => w.foes.filter((foe) => foe.beat === beat);
export const still = (names: readonly string[]): Record<string, Pose> => Object.fromEntries(names.map((name) => [name, { x: 0, y: 0, z: 0, turn: 0 }]));

// ---------- Floors and walls ----------

/** How high a door is. */
export const DOOR = 3.2;
export const floor = (x0: number, x1: number, z0: number, z1: number, more: Partial<Floor> = {}): Floor =>
  ({ shape: "box", x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, y: 0, ...more }) as Floor;
export const wall = (x0: number, x1: number, z0: number, z1: number, high = 6, more: Partial<WallBox> = {}): WallBox =>
  ({ shape: "box", x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, low: 0, high, ...more });
/** What a mover carries lies about its own middle. */
export const carried = (mover: string, hw: number, hd: number, high: number, low = 0): WallBox => ({ shape: "box", mover, x: 0, z: 0, hw, hd, low, high: low + high });

type Side = "x0" | "x1" | "z0" | "z1";
export type Holes = Partial<Record<Side, readonly (readonly [number, number])[]>>;
/** The walls round a room, with doors in them: outside of its floor, so that all of the floor can be walked on. */
export function room([x0, x1, z0, z1]: readonly [number, number, number, number], holes: Holes = {}, { y = 0, high = 6, thick = 0.3, door = DOOR } = {}): Wall[] {
  return (["x0", "x1", "z0", "z1"] as const).flatMap((side) => {
    const alongZ = side === "x0" || side === "x1";
    const [from, to] = alongZ ? [z0 - thick, z1 + thick] : [x0, x1];
    const [a, b] = side === "x0" ? [x0 - thick, x0] : side === "x1" ? [x1, x1 + thick] : side === "z0" ? [z0 - thick, z0] : [z1, z1 + thick];
    const piece = (p: number, q: number, low: number): Wall => (alongZ ? wall(a, b, p, q, y + high, { low }) : wall(p, q, a, b, y + high, { low }));
    const list = [...(holes[side] ?? [])].sort((p, q) => p[0] - q[0]);
    const ends = [from, ...list.flat(), to];
    const solid = Array.from({ length: ends.length / 2 }, (_, i) => [ends[i * 2]!, ends[i * 2 + 1]!] as const).filter(([p, q]) => q - p > 0.01);
    return [...solid.map(([p, q]) => piece(p, q, y - 0.4)), ...list.map(([p, q]) => piece(p, q, y + door))];
  });
}
/** A round wall of straight pieces about a place, without those that look towards its doors. */
export function roundWall(middle: { x: number; z: number }, r: number, count: number, doors: readonly { heading: number; half: number }[], { y = 0, high = 6, thick = 0.15 } = {}): Wall[] {
  const piece = (Math.PI * 2) / count;
  return Array.from({ length: count }, (_, i): Wall => {
    const a = i * piece;
    const open = doors.some(({ heading, half }) => Math.abs(turnTo(heading, a)) < half);
    return { shape: "box", x: middle.x + Math.sin(a) * (r + thick), z: middle.z + Math.cos(a) * (r + thick), hw: (r + thick * 2) * Math.tan(piece / 2) + 0.02, hd: thick, turn: a, low: open ? y + DOOR : y - 0.4, high: y + high };
  });
}
/** What fills the space under a slope that goes from its foot to its top along z, a little lower than the slope itself. */
export const under = (x0: number, x1: number, foot: number, top: number, y: number, rise: number, steps = 5, more: Partial<WallBox> = {}): Wall[] =>
  Array.from({ length: steps - 1 }, (_, i) => {
    const [a, b] = [foot + ((top - foot) * (i + 1)) / steps, foot + ((top - foot) * (i + 2)) / steps];
    return wall(x0, x1, Math.min(a, b), Math.max(a, b), y + (rise * (i + 1)) / steps - 0.06, { low: y - 0.4, ...more });
  });

// ---------- Amber ----------

/** Something amber that hangs bare until he shoots it. The answer is its number. */
export function hang(w: World, kind: string, { x, y, z }: Spot, { health = 14, r = 0.3 } = {}): number {
  const id = w.ids++;
  w.bolts.push({ x, y, z, was: { x, y, z }, id, kind, by: -1, vx: 0, vy: 0, vz: 0, r, damage: 0, t: 0, lasts: 1e6, weight: 0, homes: 0, health, leaves: null, ghost: true, push: 0 });
  return id;
}
/** Whether what hung there has been shot. */
export const isShot = (w: World, amber: number | null): boolean => amber !== null && !w.bolts.some(({ id }) => id === amber);
export const takeDown = (w: World, amber: number | null): void => void (w.bolts = w.bolts.filter(({ id }) => id !== amber));

// ---------- For the machine that plays ----------

const TURNS = 6.5 / 60;
/** The same steps, though he looks another way. */
export function looking(w: World, orders: Orders, to: number): Orders {
  const yaw = w.hero.yaw + clamp(turnTo(w.hero.yaw, to), -TURNS, TURNS);
  const d = orders.yaw - yaw;
  const { ahead, right } = orders;
  return { ...orders, yaw, eye: eyeOf(w, yaw, orders.pitch), ahead: ahead * Math.cos(d) + right * Math.sin(d), right: right * Math.cos(d) - ahead * Math.sin(d), fire: orders.fire && Math.abs(turnTo(yaw, to)) < 0.02 };
}
export const walking = (orders: Orders, way: number): Orders => ({ ...orders, ahead: Math.cos(way - orders.yaw), right: -Math.sin(way - orders.yaw) });
export const standing = (orders: Orders): Orders => ({ ...orders, ahead: 0, right: 0 });
export const goingTo = (w: World, orders: Orders, to: { x: number; z: number }): Orders => walking(orders, headingTo(w.hero, to));
/** Looks at something and shoots it, wherever he goes. */
export function shooting(w: World, orders: Orders, at: Spot): Orders {
  const { hero } = w;
  const way = headingTo(hero, at);
  const seen = looking(w, orders, way);
  const down = Math.atan2(hero.y + 1.65 - at.y, flatGap(at, hero));
  const pitch = hero.pitch + clamp(down - hero.pitch, -TURNS, TURNS);
  return { ...seen, pitch, eye: eyeOf(w, seen.yaw, pitch), aim: true, fire: Math.abs(turnTo(seen.yaw, way)) < 0.03 && Math.abs(pitch - down) < 0.03 };
}
/** Nobody fights him just now: nothing that he sees or that is close. */
export const isCalm = (w: World, near = 9): boolean => !w.foes.some((foe) => foe.mood !== "held" && flatGap(foe, w.hero) < near && Math.abs(foe.y - w.hero.y) < 3.5);

export const comes = (who: Arrival["who"], x: number, z: number, more: Partial<Arrival> = {}): Arrival => ({ who, x, z, ...more });
