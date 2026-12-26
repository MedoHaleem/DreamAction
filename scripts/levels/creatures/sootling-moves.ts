import { SOOTLING, sootling } from "../../../src/levels/foes/sootling";
import type { Moment } from "../../arena/creatures/rig";
import { drift, ease, flow } from "./motion";
import { luck } from "./sootling-rig";
import { type Timing, TURN } from "./terror-kit";

/** The single movements of the Flue-Crawler as layers that are laid over one another: its life, its gallop, its blow, and its answers. By eye. */

const { tune } = sootling;
export const timing: Timing = { tune, gait: "scuttle", strike: "sweep", gather: 0.45, hits: 0.12, broken: SOOTLING.broken, round: 0.42 };

/** Where a hand or foot is beside its place on the floor: outwards, up, forwards; how far it nods, how freely it hangs, 0 to 1, and how far its knee is turned out. */
export interface Limb { out: number; up: number; forth: number; nod: number; yaw: number; loose: number; splay: number }
/** All that can be moved, as differences from the body as it is modelled: metres and radians. */
export interface Stance {
  x: number; y: number; z: number; nod: number; yaw: number; roll: number;
  pot: number; potRoll: number; chest: number; chestZ: number; chestYaw: number; neck: number; neckZ: number;
  head: number; headY: number; headZ: number; headYaw: number; headRoll: number; hatY: number; hat: number; hatYaw: number; hatRoll: number; cowl: number; cowlRoll: number; jaw: number;
  /** By their sides: `arm-1`, `arm1`, `leg-1`, `leg1`. */
  limbs: Record<string, Limb>;
}
const still = (): Limb => ({ out: 0, up: 0, forth: 0, nod: 0, yaw: 0, loose: 0, splay: 0 });
export const stance = (): Stance => ({
  x: 0, y: 0, z: 0, nod: 0, yaw: 0, roll: 0, pot: 0, potRoll: 0, chest: 0, chestZ: 0, chestYaw: 0, neck: 0, neckZ: 0, head: 0, headY: 0, headZ: 0, headYaw: 0, headRoll: 0,
  hatY: 0, hat: 0, hatYaw: 0, hatRoll: 0, cowl: 0, cowlRoll: 0, jaw: -0.24, limbs: { "arm-1": still(), arm1: still(), "leg-1": still(), leg1: still() },
});
export type Keys = readonly (readonly [number, number])[];
/** Up and down again between two seconds, softly at both ends. */
export const hump = (from: number, to: number, t: number): number => { const k = (t - from) / (to - from); return k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k) ** 2; };

/** Breath, weight that goes from one hand to the other, glances, and habits that come when they like. `much` is how free it is for them. */
export function lives(p: Stance, { time, seed }: Moment, much: number): void {
  const breath = (t: number): number => Math.sin(t * 2.2 + seed * 1.7 + 0.5 * drift(t, seed, 0.2));
  const sways = (t: number): number => drift(t, seed, 0.21);
  p.y += much * (0.011 * breath(time) - 0.012);
  p.x += much * 0.03 * sways(time);
  p.z += much * 0.018 * drift(time, seed + 5, 0.17);
  p.nod += much * (0.016 * breath(time - 0.1) + 0.02 * drift(time, seed + 5, 0.17));
  p.roll -= much * 0.045 * sways(time - 0.08);
  p.chest += much * 0.028 * breath(time - 0.18);
  p.pot -= much * 0.02 * breath(time - 0.35);
  p.potRoll += much * 0.035 * sways(time - 0.3);
  p.neck += much * 0.035 * breath(time - 0.3);
  // It looks at something, holds it, and looks at something else.
  const beat = time * 0.62 + seed * 0.37;
  const [n, k] = [Math.floor(beat), beat - Math.floor(beat)];
  const glance = (i: number, of: number): number => (luck(i * 3.1 + seed + of) - 0.5) * 2;
  const looks = (of: number, by = 0): number => { const go = ease(0.02 + by, 0.3 + by, k); return glance(n - 1, of) * (1 - go) + glance(n, of) * go; };
  p.headYaw += much * 0.34 * looks(0);
  p.chestYaw += much * 0.07 * looks(0, 0.1);
  p.head += much * 0.1 * looks(11);
  p.headRoll += much * (0.14 * looks(23, 0.06) + 0.04 * sways(time - 0.4));
  // Now and then its skull creeps round under the hat, stays there, and is back at once.
  const round = time * 0.21 + seed * 0.61;
  const [turn, at] = [Math.floor(round), (round - Math.floor(round)) / 0.21];
  const creeps = luck(turn + seed) > 0.42 ? much * (luck(turn + 9) > 0.5 ? 1 : -1) * flow([[0, 0], [1.3, 0.8], [1.9, 1.05], [2.4, 1.05], [2.66, -0.1], [2.95, 0]], at) : 0;
  p.headYaw += creeps;
  p.hatYaw -= creeps;
  // It taps the floor with one hand, as a sweep knocks at a flue.
  const taps = time * 0.17 + seed * 0.29;
  const [tap, s] = [(taps - Math.floor(taps)) / 0.17, luck(Math.floor(taps) + 4) > 0.5 ? 1 : -1];
  const hand = p.limbs[`arm${s}`]!;
  const lifts = 0.075 * hump(0.4, 1.0, tap) + 0.04 * hump(1.0, 1.4, tap) + 0.03 * hump(1.4, 1.8, tap);
  hand.up += much * lifts;
  hand.nod -= much * 2.2 * lifts;
  p.x -= much * s * 0.35 * (0.05 * hump(0.1, 2.0, tap));
  p.jaw += 0.045 * Math.max(0, drift(time, seed + 2, 0.8)) + 0.02 * breath(time - 0.2);
  p.cowl += 0.03 * drift(time, seed + 3, 0.5);
  p.cowlRoll += 0.03 * drift(time, seed + 8, 0.43);
}

/** A round of its gallop in metres, and the share of it for which a foot stands. */
const [LONG, STANDS] = [2.1, 0.3];
const PHASES: Readonly<Record<string, number>> = { arm1: 0, "arm-1": 0.16, leg1: 0.52, "leg-1": 0.68 };
/** From 0 to 1 through the air: it leaves and meets the floor as fast as the floor goes by. */
const over = (k: number): number => { const m = -(1 - STANDS) / STANDS; return 3 * k * k - 2 * k ** 3 + m * (2 * k ** 3 - 3 * k * k + k); };
/** Hind legs push, it flies, its hands catch it and pull: the back bends with it, and the pot comes along a little late. */
export function gallops(p: Stance, { way, trod = way, speed, turning = 0, surge }: Moment, much: number): void {
  if (much <= 0) return;
  const round = trod / LONG;
  const wave = (by: number, times = 1): number => Math.cos(TURN * times * (round - 0.26 - by));
  // While it leads over into standing its speed is gone already: then it runs out straight ahead.
  const fast = Math.hypot(speed.ahead, speed.left);
  const [forth, aside] = fast < 0.05 ? [1, 0] : [speed.ahead / fast, speed.left / fast];
  p.y += much * (-0.085 - 0.026 * wave(0, 2) + 0.012 * wave(0.4));
  p.z += much * 0.025 * wave(0.3);
  p.nod += much * (0.03 + 0.115 * wave(0));
  p.roll += much * 0.03 * wave(0.12);
  p.yaw += much * 0.035 * wave(0.2);
  p.chest += much * -0.075 * wave(0.07);
  p.pot += much * 0.05 * wave(0.17);
  p.potRoll += much * 0.045 * wave(0.3);
  p.neck += much * (0.05 - 0.055 * wave(0.1));
  // Its eyes stay on him, whatever its back does.
  p.head += much * (-0.06 - 0.04 * wave(0.14));
  p.headZ += much * 0.012 * wave(0.35);
  p.jaw += much * (0.03 + 0.05 * wave(0.22));
  p.hat += much * 0.02 * wave(0.25);
  p.cowl += much * 0.07 * wave(0.3);
  p.cowlRoll += much * 0.05 * wave(0.4, 2);
  // It throws its weight into a turn and into a start, and sits back as it brakes.
  const [turns, starts] = [Math.max(-5, Math.min(5, turning)), Math.max(-20, Math.min(20, surge?.ahead ?? 0))];
  p.roll -= much * (0.045 * turns - 0.004 * Math.max(-20, Math.min(20, surge?.left ?? 0)));
  p.headYaw += much * 0.07 * turns;
  p.chestYaw += much * 0.03 * turns;
  p.nod += much * 0.007 * starts;
  p.z += much * 0.004 * starts;
  for (const [name, limb] of Object.entries(p.limbs)) {
    const phase = round + PHASES[name]!;
    const k = phase - Math.floor(phase);
    const air = (k - STANDS) / (1 - STANDS);
    const along = LONG * STANDS * (k < STANDS ? 0.5 - k / STANDS : over(air) - 0.5);
    const arm = name.startsWith("arm");
    limb.forth += much * (along * forth + (arm ? -0.12 : -0.05));
    limb.out += much * along * aside * (name.includes("-") ? -1 : 1);
    // Its thighs would go through the clay if its knees did not go out past it.
    if (!arm) limb.splay += much;
    if (k < STANDS) continue;
    // The hand trails as it leaves, and opens before it lands.
    const lifted = Math.sin(Math.PI * air) ** 2;
    const nod = (arm ? 0.95 : 0.7) * Math.sin(Math.PI * Math.min(1, air * 1.35)) ** 2 - 0.28 * hump(0.62, 1, air);
    limb.nod += much * nod;
    limb.up += much * (lifted * (arm ? 0.13 : 0.1) * (1.2 - 0.4 * air) + 0.2 * Math.max(0, Math.sin(nod)) + 0.05 * hump(0.62, 1, air));
  }
}

/** Seconds from the start of its leap, one time for warning, blow and rest: so each goes on where the other ends. */
export const fromLeap = (act: string, t: number): number => (act === "windup" ? t - tune.windup : act === "rest" ? t + tune.lunge : t);
const GATHER: Keys = [[-0.72, 0], [-0.44, 1], [-0.34, 0.94], [-0.14, 0]];
const HELD: Keys = [[-0.4, 0], [-0.14, 0.97], [-0.035, 1.04], [0.15, 0]];
const BLOW: Keys = [[-0.05, 0], [0.12, 1], [0.21, 1.08], [0.4, 0.92], [0.8, 0.42], [1.35, 0]];
/** It comes down on its hands, folds low over them, and gets up again. */
const LANDS: Keys = [[0.3, 0], [0.47, 1], [0.72, 0.62], [0.95, 0.68], [1.5, 0]];
/** Where its hands go: high and wide, then down and across in front of it, and to the floor ahead, where they stay until each steps back. */
const OUT: Keys = [[-0.72, 0], [-0.44, 0.1], [-0.13, 0.33], [-0.04, 0.38], [0.05, 0.22], [0.12, -0.12], [0.2, -0.36], [0.28, -0.3], [0.4, -0.06]];
const UP: Keys = [[-0.7, 0], [-0.44, 0.13], [-0.13, 1.2], [-0.04, 1.3], [0.04, 1.0], [0.12, 0.5], [0.2, 0.24], [0.3, 0.13], [0.4, 0]];
const FORTH: Keys = [[-0.72, 0], [-0.44, -0.17], [-0.13, -0.13], [-0.05, -0.2], [0.04, 0.14], [0.12, 0.54], [0.2, 0.6], [0.3, 0.48], [0.4, 0.26]];
const NOD: Keys = [[-0.72, 0], [-0.44, 0.55], [-0.13, -1.2], [-0.04, -1.55], [0.06, -0.6], [0.15, 0.6], [0.26, 0.4], [0.4, 0]];
export function strikes(p: Stance, at: number): void {
  const [gather, held, blow, lands] = [GATHER, HELD, BLOW, LANDS].map((keys) => (t: number) => flow(keys, t)) as [(t: number) => number, (t: number) => number, (t: number) => number, (t: number) => number];
  // Hips first, then chest, neck and skull, the chimney last.
  const [hips, back, neck, skull, hat] = [at + 0.03, at, at - 0.02, at - 0.035, at - 0.07];
  const flies = Math.sin(Math.PI * Math.min(1, Math.max(0, at / 0.4))) ** 1.5;
  const trembles = 0.012 * ease(-0.16, -0.08, at) * ease(0.03, -0.01, at) * Math.sin(at * 62);
  p.y += -0.17 * gather(hips) + 0.1 * held(hips) + 0.13 * flies - 0.03 * blow(hips) - 0.25 * lands(hips);
  p.z += -0.17 * gather(hips) - 0.13 * held(hips) + 0.2 * blow(hips) - 0.05 * lands(hips);
  p.nod += 0.1 * gather(hips) - 0.62 * held(hips) + 0.2 * blow(hips) + 0.05 * lands(back);
  p.pot += 0.13 * gather(neck) + 0.05 * held(hat) - 0.1 * blow(hat) + 0.07 * lands(hat);
  p.chest += 0.12 * gather(back) - 0.14 * held(back) + 0.17 * blow(back) + 0.08 * lands(back);
  p.chestZ += -0.1 * gather(back) + 0.07 * held(back) + 0.06 * blow(back) - 0.05 * lands(back);
  p.neck += 0.2 * gather(neck) - 0.5 * held(neck) + 0.3 * blow(neck) + 0.1 * lands(neck) + trembles;
  p.neckZ += -0.05 * gather(neck);
  p.head += -0.3 * gather(skull) + 0.74 * held(skull) - 0.3 * blow(skull) - 0.2 * lands(skull) + trembles;
  p.headY += 0.08 * held(skull);
  p.headZ += 0.06 * blow(skull);
  p.jaw += -0.24 * gather(skull) + 0.4 * held(skull) + 0.36 * blow(neck) - 0.1 * lands(hat);
  p.hat += -0.05 * gather(hat) + 0.05 * held(hat) - 0.1 * hump(0.1, 0.34, at);
  p.hatY += 0.035 * hump(0.08, 0.3, at) + 0.03 * hump(0.42, 0.62, at);
  p.cowl += 0.2 * hump(0.12, 0.42, at) - 0.12 * hump(0.45, 0.7, at);
  p.cowlRoll += 0.08 * hump(0.44, 0.8, at) * Math.sin(at * 40);
  for (const s of [-1, 1] as const) {
    const hand = p.limbs[`arm${s}`]!, foot = p.limbs[`leg${s}`]!;
    // Its right hand leads by a hair, so that the two brushes cross.
    const own = at - (s > 0 ? 0.018 : 0);
    // One after the other they go back to where it stands.
    const back = ease(s > 0 ? 0.98 : 0.72, s > 0 ? 1.28 : 1.02, at);
    const steps = 0.09 * hump(s > 0 ? 0.98 : 0.72, s > 0 ? 1.28 : 1.02, at);
    hand.out += flow(OUT, own) * (1 - back);
    hand.up += flow(UP, own) + steps + 0.045 * hump(-0.7, -0.34, own);
    hand.forth += flow(FORTH, own) * (1 - back);
    hand.nod += flow(NOD, own - 0.02) + 3 * steps;
    hand.yaw += -0.5 * hump(0.02, 0.36, own);
    hand.loose += 0.45 * flow(HELD, own) + 0.3 * hump(0.02, 0.36, own);
    // Its feet stand until it leaps; then they trail behind it and are under it as it lands.
    const lifts = Math.min(1, Math.max(0, (at - (s > 0 ? 0.03 : 0.05)) / 0.34));
    foot.up += 0.17 * Math.sin(Math.PI * lifts) ** 2 + 0.09 * hump(0.015, 0.22, at);
    foot.forth += -0.34 * hump(0.02, 0.4, at) + 0.05 * flow(BLOW, at);
    foot.nod += 0.9 * hump(0.02, 0.3, at);
    foot.out += 0.03 * flow(HELD, at);
  }
}
