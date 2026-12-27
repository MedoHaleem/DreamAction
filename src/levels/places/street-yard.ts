import { clamp, flatGap, near, type Spot } from "../world";
import { isPast, running, say, type Street } from "./street-common";
import { DOGS, inFrame, put, STEPS, YARD } from "./street-plan";

/**
 * The school yard, the second time: it is gone, and only the chalk has stayed. The leads of the three dogs are the ground
 * now. They sway as before: each has its loose end near the next, and there he goes over, while they lie close together.
 */
export interface YardOwn {
  /** Seconds he has been beside the chalk. */
  inside: number;
  /** How far the white has taken the yard, 0..1. */
  bare: number;
  /** Soles that have been drawn so far. */
  soles: number;
}
export const LEADS = { half: 1.05, bites: 13, sways: 1.5, pace: 0.9 } as const;
/** White soles of chalk from the third lead to the gate, as far apart as an old man steps. */
export const SOLES: readonly Spot[] = Array.from({ length: 8 }, (_, i) => put(YARD, 4.2 - i * 0.58 + (i % 2 ? 0.17 : -0.17), 27.6 + i * 0.66));
export const SOLE_R = 0.95;
export const freshYard = (): YardOwn => ({ inside: 0, bare: 0, soles: 0 });

/** A lead as it lies just now, from its peg at the wall to its loose end. */
export function leadNow(dog: number, seconds: number): { from: Spot; to: Spot; side: readonly [number, number]; forth: readonly [number, number] } {
  const { side, forth } = DOGS[dog]!;
  const end = -Math.sign(side) * (dog === 2 ? 6.2 : 8);
  // The loose end of the first goes back and forth towards the second, that of the second towards the first, and so on.
  const sway = LEADS.sways * Math.sin(seconds * LEADS.pace + dog * Math.PI);
  const to = forth + (dog === 0 ? 0.9 : dog === 1 ? -0.6 : -0.9) + sway;
  return { from: put(YARD, side, forth), to: put(YARD, end, to), side: [side, end], forth: [forth, to] };
}
/** Metres by which a place lies on chalk, or on the stoop; below 0 it lies in the white. */
export function chalkAt(w: Street, at: Spot): number {
  const { side, forth } = inFrame(YARD, at);
  if (at.y > 0.15 || side > 11 || forth > 32) return 9;
  const [stoop, foot] = [STEPS[0]!, STEPS.at(-1)!];
  if (side > foot.a - 0.6 && forth > stoop.from - 1 && forth < foot.to + 1.6) return 9;
  const leads = DOGS.map((_, i) => {
    const lead = leadNow(i, w.dream);
    const [dx, dz] = [lead.side[1] - lead.side[0], lead.forth[1] - lead.forth[0]];
    const k = clamp(((side - lead.side[0]) * dx + (forth - lead.forth[0]) * dz) / (dx * dx + dz * dz), 0, 1);
    return LEADS.half - Math.hypot(side - lead.side[0] - dx * k, forth - lead.forth[0] - dz * k);
  });
  return Math.max(...leads, ...SOLES.map((one) => SOLE_R - flatGap(one, at)));
}
export const isBare = (w: Street): boolean => running(w, "leads") || running(w, "gone");

export function stepYard(w: Street, dt: number): void {
  const it = w.own.yard;
  const { hero } = w;
  it.bare = near(it.bare, isPast(w, "nothing") && !isPast(w, "gone") ? 1 : 0, 0.3, dt);
  if (!isBare(w)) return;
  const soles = clamp(Math.floor((inFrame(YARD, hero).forth - 24) / 0.7), 0, SOLES.length);
  if (running(w, "gone") && soles > it.soles) {
    it.soles = soles;
    say(w, "sole", SOLES[soles - 1]!);
  }
  if (chalkAt(w, hero) > 0 || !hero.on) {
    it.inside = 0;
    return;
  }
  const lost = Math.min(hero.health, LEADS.bites * dt);
  hero.health -= lost;
  w.lostHealth += lost;
  if (it.inside === 0 || Math.floor(it.inside) !== Math.floor(it.inside + dt)) say(w, "white-bites", hero);
  it.inside += dt;
}
