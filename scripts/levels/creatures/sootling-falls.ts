import { ease, flow, swing } from "./motion";
import { hump, type Keys, type Stance } from "./sootling-moves";

/** What the Flue-Crawler does when it is hit, broken and felled: layers for its stance. By eye. */

/** A shot that only stings: the skull is knocked back first, the rest follows it and comes back. */
export function stings(p: Stance, t: number): void {
  const hit = (by: number): number => flow([[0, 0], [0.05, 1], [0.17, 0]], t - by);
  p.head -= 0.24 * hit(0);
  p.headRoll += 0.1 * hit(0);
  p.neck -= 0.1 * hit(0.01);
  p.z -= 0.05 * hit(0.015);
  p.y -= 0.03 * hit(0.015);
  p.jaw += 0.2 * hit(0);
  p.hat -= 0.08 * hit(0);
}

/** One that it feels: thrown back upon its haunches, its skull swings out and settles, one hand catches it behind. */
const THROWN: Keys = [[0, 0], [0.1, 1], [0.24, 0.72], [0.7, 0]];
export function reels(p: Stance, t: number): void {
  const thrown = (by: number): number => flow(THROWN, t - by);
  const whips = swing((s) => flow([[0, 0], [0.07, 1], [0.2, 0]], s), t, { hz: 2.6, damp: 0.24 });
  p.z -= 0.2 * thrown(0.02);
  p.y -= 0.15 * thrown(0.03);
  p.nod -= 0.3 * thrown(0.02);
  p.roll += 0.14 * thrown(0.03);
  p.yaw += 0.1 * thrown(0.02);
  p.pot -= 0.1 * thrown(0.08);
  p.potRoll -= 0.12 * thrown(0.1);
  p.neck -= 0.22 * thrown(0);
  p.head += 0.12 * thrown(0) - 0.3 * whips;
  p.headYaw += 0.55 * whips;
  p.headRoll += 0.3 * whips;
  p.hat -= 0.12 * thrown(0.05);
  p.hatRoll -= 0.16 * whips;
  p.cowlRoll += 0.2 * swing((s) => hump(0.02, 0.2, s), t, { hz: 4, damp: 0.16 });
  p.jaw += 0.3 * thrown(0);
  const hand = p.limbs["arm-1"]!;
  hand.up += 0.16 * hump(0.02, 0.36, t) + 0.06 * hump(0.42, 0.68, t);
  hand.out += 0.14 * ease(0.03, 0.34, t) * (1 - ease(0.42, 0.68, t));
  hand.forth -= 0.1 * ease(0.03, 0.34, t) * (1 - ease(0.42, 0.68, t));
  hand.nod += 0.5 * hump(0.02, 0.36, t);
}

/** The seconds in which it coughs up its fire while it is broken. */
export const COUGHS = [0.36, 0.74, 1.1] as const;
/** A cough: a breath drawn in, a jerk from the belly, and out. */
export const cough = (t: number): number => COUGHS.reduce((sum, at, i) => sum + (1 - 0.14 * i) * flow([[-0.17, 0], [-0.06, -0.32], [0.035, 1], [0.27, 0]], t - at), 0);
export function chokes(p: Stance, t: number): void {
  const down = (by: number): number => flow([[0, 0], [0.17, 1.05], [0.32, 1], [1.2, 0.95], [1.6, 0]], t - by);
  const bursts = (by: number): number => flow([[0, 0], [0.075, 1], [0.32, 0]], t - by);
  const sways = (by: number): number => down(0) * Math.sin((t - by) * 4.6);
  p.y += -0.25 * down(0.02) + 0.1 * cough(t) + 0.06 * bursts(0);
  p.z += -0.1 * down(0.02) - 0.1 * bursts(0.01) + 0.05 * cough(t);
  p.x += 0.035 * sways(0);
  p.nod += -0.32 * down(0.02) + 0.2 * cough(t);
  p.roll += 0.09 * sways(0.05) - 0.07 * down(0.05);
  p.pot += 0.1 * down(0.1) - 0.12 * cough(t - 0.06);
  p.potRoll += 0.1 * sways(0.2);
  p.chest += 0.22 * cough(t - 0.012);
  p.neck += -0.12 * down(0) - 0.3 * bursts(0) + 0.36 * cough(t - 0.025);
  p.head += -0.06 * down(0) - 0.5 * bursts(0.01) + 0.3 * cough(t - 0.045);
  p.headRoll += 0.16 * sways(0.12);
  p.headYaw += 0.12 * sways(0.3);
  p.jaw += 0.12 * down(0) + 0.42 * bursts(0) + 0.4 * cough(t - 0.02);
  p.hatY += 0.05 * Math.max(0, cough(t - 0.05)) + 0.06 * bursts(0.02);
  p.hatRoll += 0.09 * sways(0.25);
  p.cowl -= 0.45 * Math.max(0, cough(t - 0.06)) + 0.3 * bursts(0.03);
  p.cowlRoll += 0.12 * sways(0.4);
  // One hand goes to its throat; upon the other it hardly stands.
  const holds = ease(0.06, 0.36, t) * (1 - ease(1.24, 1.56, t));
  const [throat, prop] = [p.limbs["arm1"]!, p.limbs["arm-1"]!];
  throat.out -= 0.24 * holds;
  throat.up += 0.27 * holds + 0.1 * cough(t - 0.03) * holds;
  throat.forth -= 0.16 * holds + 0.05 * cough(t - 0.03) * holds;
  throat.nod -= 0.5 * holds;
  throat.loose += 0.3 * holds;
  prop.up += 0.1 * hump(0.02, 0.3, t) + 0.07 * hump(1.3, 1.58, t);
  prop.out += 0.12 * ease(0.03, 0.29, t) * (1 - ease(1.31, 1.57, t));
}

/** Felled: it arches, its legs give way, the pot drops, rebounds and rolls, and its limbs fold up as a dead spider's do. */
export function dies(p: Stance, t: number): void {
  const arches = (by: number): number => flow([[0, 0], [0.13, 1], [0.36, 0]], t - by);
  const drops = (by: number): number => { const s = t - by; return s < 0.12 ? 0 : s < 0.42 ? ((s - 0.12) / 0.3) ** 2 : 1 - 0.13 * hump(0.42, 0.6, s) - 0.03 * hump(0.6, 0.7, s); };
  const curls = ease(0.34, 0.86, t);
  p.y += 0.09 * arches(0) - 0.47 * drops(0);
  p.z -= 0.06 * arches(0);
  p.nod += -0.34 * arches(0) + 0.1 * drops(0.02);
  p.roll += 0.42 * ease(0.26, 0.9, t) - 0.05 * hump(0.7, 1.1, t);
  p.yaw += 0.2 * ease(0.3, 0.95, t);
  p.pot -= 0.1 * drops(0.03);
  p.chest += -0.1 * arches(0) + 0.3 * curls;
  p.neck += -0.45 * arches(0.01) + 0.4 * drops(0.05) + 0.14 * hump(0.45, 0.65, t);
  p.head += -0.4 * arches(0.02) + 0.5 * drops(0.08);
  p.headYaw += 0.5 * ease(0.2, 0.7, t);
  p.headRoll += 0.35 * ease(0.2, 0.7, t);
  p.jaw += 0.4 * arches(0) + 0.1 * drops(0.1) - 0.12 * curls;
  for (const [name, limb] of Object.entries(p.limbs)) {
    const arm = name.startsWith("arm");
    const flung = arches(name.includes("-") ? 0.02 : 0);
    limb.up += (arm ? 0.3 : 0.03) * flung + 0.05 * drops(0.02) + 0.13 * curls * (arm ? 1 : 1.25);
    limb.out += (arm ? 0.12 : 0.02) * flung + 0.16 * drops(0) - 0.24 * curls;
    limb.forth += arm ? 0.12 * flung - 0.2 * curls : 0.16 * curls;
    limb.nod += (arm ? -0.8 : 0) * flung + 0.9 * curls;
  }
}
