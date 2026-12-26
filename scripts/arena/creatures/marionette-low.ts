import { ATTACKS } from "../../../src/arena/marionette-acts";
import { between, DEATH, dropped, flying, HANGING, type Keys, mix, MORE, plus, posture, swing, TAUT } from "./marionette-acts";
import type { Foot, Posture, StringName, Three } from "./marionette-rig";
import { type Moment, smooth, through } from "./rig";

/**
 * What the Marionette does only in its level: it flings its left hand as well, slips when nothing holds a leg any more, and
 * at last, when the bar has fallen on its back, goes on as a spider on all fours: knees and elbows higher than its trunk,
 * the head turned up to him, no string left. Its joints are led as in `marionette-acts.ts`; the bar and what lashes from it
 * belong to `scripts/levels/creatures/marionette.ts`.
 */

const TAU = Math.PI * 2;

// ---------- The other hand ----------
const turned = ([x, y, z]: Three): Three => [-x, y, z];
const leaned = ([x, y, z]: Three): Three => [x, -y, -z];
const swapped = <T>([a, b]: readonly [T, T]): readonly [T, T] => [b, a];
/** The same posture seen in a mirror. */
const mirror = (p: Posture): Posture => ({
  lift: p.lift, spin: [-p.spin[0]], hips: turned(p.hips), lean: leaned(p.lean), chest: leaned(p.chest), head: leaned(p.head), jaw: p.jaw, askew: [-p.askew[0], -p.askew[1]], drop: swapped(p.drop), off: p.off, fell: turned(p.fell), rolled: leaned(p.rolled),
  footL: p.footR, footR: p.footL, knees: swapped(p.knees), handL: turned(p.handR), handR: turned(p.handL), elbowL: turned(p.elbowR), elbowR: turned(p.elbowL),
  pointL: turned(p.pointR), pointR: turned(p.pointL), palmL: turned(p.palmR), palmR: turned(p.palmL), aim: swapped(p.aim), curl: swapped(p.curl), claw: swapped(p.claw), fan: swapped(p.fan), play: swapped(p.play), big: swapped(p.big), split: swapped(p.split),
  cross: turned(p.cross), tip: leaned(p.tip), skirt: [p.skirt[0], p.skirt[1], -p.skirt[2]], scarf: p.scarf, slack: [p.slack[1], p.slack[0], p.slack[3], p.slack[2], p.slack[5], p.slack[4]],
});

// ---------- Slipped ----------
/** One leg has gone from under it, and it hangs over the arm it fell on: the crack is as high as his breast. */
const SLIPPED = posture(HANGING, {
  hips: [0.1, -1.3, -0.35], lean: [0.62, -0.1, 0.16], chest: [0.72, -0.15, 0.1], head: [-0.72, 0.35, -0.12], jaw: [0.45], footL: [0.75, 0.55, 0, -0.35, 0.9], footR: [0.12, -1.1, 0.05, 2.0, 0.2],
  handL: [1.05, 0.3, 0.75], handR: [-0.95, 0.9, 0.35], elbowL: [2, 1.6, -0.4], elbowR: [-1.8, 1.6, -0.5], pointL: [0.6, -0.1, 0.8], palmL: [0, -1, 0], aim: [1, 0.1], curl: [0.2, 0.5], fan: [0.8, 0.3], big: [1.5, 1.2],
  cross: [0, -0.4, 0.1], tip: [-0.25, 0, -0.3], slack: [0.5, 0.6, 0.45, 0.5, 0.6, 0.6],
});
const SLIP: Keys = [
  [0, posture(HANGING, { hips: [0, -0.5, 0], chest: [0.5, -0.6, 0], head: [0.2, 0.6, -0.2] })],
  [0.14, posture(HANGING, { hips: [0.12, -0.5, -0.1], lean: [0, 0, 0.3], chest: [0.2, 0, 0.25], head: [-0.3, 0.2, 0.4], jaw: [0.5], footL: [0.6, 0.5, 0.25, -0.5, 0.7], footR: [0.12, -0.3, 0, 0.8, 0.3], handL: [1.5, 2.9, 0.4], handR: [-1.4, 3, 0.2] })],
  [0.34, posture(SLIPPED, { hips: [0.1, -1.4, -0.35], chest: [0.9, -0.15, 0.1], head: [-0.3, 0.35, 0] })], [0.5, SLIPPED], [1.6, SLIPPED],
  [1.95, posture(HANGING, { hips: [0.05, -0.7, -0.2], chest: [0.55, 0, 0], head: [0.4, 0, 0.2], footL: [0.35, 0.3, 0.05, 0.2, 0.4], footR: [0.1, -0.5, 0.05, 1.1, 0.2], slack: TAUT })],
  [2.4, HANGING],
];

// ---------- On all fours ----------
const GONE_UP: Partial<Posture> = { cross: [0, 14, 0], tip: [-0.42, 0, 0], slack: TAUT };
/** Its hands and feet wide around it, its trunk slung low between them. */
export const CROUCHED = posture(HANGING, {
  hips: [0, -1.0, -0.78], lean: [1.12, 0, 0], chest: [0.16, 0, 0], head: [-1.14, 0.05, 0.1], jaw: [0.25], footL: [0.62, -0.62, 0, 0.75, 0.75], footR: [0.66, -0.86, 0, 0.85, 0.75], knees: [0.95, 0.95],
  handL: [1.12, 0.32, 0.92], handR: [-1.08, 0.32, 0.74], elbowL: [2.1, 2.6, -0.2], elbowR: [-2.1, 2.6, -0.2], pointL: [0.35, -0.12, 0.95], pointR: [-0.4, -0.12, 0.92], palmL: [0, -1, -0.1], palmR: [0, -1, -0.1], aim: [1, 1],
  curl: [0.25, 0.3], claw: [0.55, 0.55], fan: [0.95, 0.95], big: [1.5, 1.5], split: [0.6, 0.6], skirt: [0, 0, 0], ...GONE_UP,
});
const MANNERS = 3.2;
function crouch(t: number): Posture {
  const k = (t / MANNERS) * TAU;
  // It sways over its hands and cocks its head, first slowly and then with a jerk.
  const cocks = through([[0, 0], [0.9, 0.6], [1.5, 0.62], [1.56, -0.7], [2.5, -0.62], [2.56, 0.1], [MANNERS, 0]], t % MANNERS);
  return posture(CROUCHED, {
    hips: plus(CROUCHED.hips, [0.06 * Math.sin(k), 0.03 * Math.sin(2 * k), 0]), chest: plus(CROUCHED.chest, [0.03 * Math.sin(2 * k), 0, 0.06 * Math.sin(k)]), head: plus(CROUCHED.head, [0, 0.12 * Math.sin(k), 0.8 * cocks]), jaw: [0.25 + 0.15 * Math.abs(cocks)],
    handL: plus(CROUCHED.handL, [0, 0.14 * Math.max(0, Math.sin(k)), 0]), play: [0.12 * Math.max(0, Math.sin(k)), 0.12 * Math.max(0, -Math.sin(k))],
  });
}
/** Metres to a round of its four limbs; it runs in short quick steps. */
const PACE = 1.7;
const HOLDS = 0.5;
function crawl({ way, speed: { ahead, left }, time }: Moment): Posture {
  const phase = way / PACE - Math.floor(way / PACE);
  const fast = Math.min(1, Math.hypot(ahead, left));
  // Led sideways it has no metres of its own to count, so there it steps by the clock.
  const side = Math.abs(ahead) < 0.8 ? (time * 1.8) % 1 : phase;
  const limb = (offset: number): readonly [on: number, up: number] => {
    const k = (side + offset) % 1;
    const reach = (PACE * HOLDS) / 2;
    if (k < HOLDS) return [Math.sign(ahead || 1) * (reach - PACE * k) * Math.min(1, Math.abs(ahead)), 0];
    const s = (k - HOLDS) / (1 - HOLDS);
    return [Math.sign(ahead || 1) * (-reach + 2 * reach * smooth(0, 1, s)) * Math.min(1, Math.abs(ahead)), 0.34 * Math.sin(Math.PI * s) * fast];
  };
  const [a, b] = [limb(0), limb(0.5)];
  const foot = (base: Foot, [on, up]: readonly [number, number]): Foot => [base[0], base[1] + on * 0.8, up, base[3] + 0.4 * up, base[4]];
  const roll = Math.sin(side * TAU);
  return posture(CROUCHED, {
    hips: plus(CROUCHED.hips, [0.09 * roll * fast, 0.05 * Math.cos(side * TAU * 2) * fast, 0]), lean: plus(CROUCHED.lean, [0, 0.14 * roll * fast, 0.08 * roll * fast]), chest: plus(CROUCHED.chest, [0, -0.2 * roll * fast, 0]),
    head: plus(CROUCHED.head, [0.04 * Math.cos(side * TAU * 2), 0.06 * roll, 0.25 * Math.sin(time * 3.1)]), jaw: [0.3 + 0.12 * Math.sin(time * 9)],
    handL: plus(CROUCHED.handL, [0, a[1], a[0]]), handR: plus(CROUCHED.handR, [0, b[1], b[0]]), footL: foot(CROUCHED.footL, b), footR: foot(CROUCHED.footR, a), scarf: [-0.3 * fast, 0.3 * fast],
  });
}

// ---------- Flat on the floor ----------
const FLAT = posture(CROUCHED, {
  hips: [0, -1.62, -0.85], lean: [1.42, 0.05, 0.04], chest: [0.1, 0, 0], head: [-0.95, 0.15, 0.3], jaw: [0.5], footL: [0.75, -1.35, 0.04, 1.9, 0.75], footR: [0.7, -1.5, 0.05, 2.0, 0.7], knees: [1.3, 1.3],
  handL: [1.45, 0.38, 0.85], handR: [-1.4, 0.36, 1.05], elbowL: [2.4, 1.2, -0.2], elbowR: [-2.4, 1.2, -0.2], pointL: [0.7, -0.03, 0.7], pointR: [-0.6, -0.03, 0.8], curl: [0.5, 0.4], claw: [0.2, 0.2], fan: [0.5, 0.6],
});
const PUSHED = posture(CROUCHED, { hips: [0, -1.2, -0.8], lean: [1.25, 0, 0], chest: [0.3, 0, 0], head: [-0.4, 0, -0.25] });
const SPRAWL: Keys = [[0, CROUCHED], [0.16, posture(CROUCHED, { hips: [0, -0.85, -0.85], head: [-1.5, 0.2, 0.3], jaw: [0.6], handL: [1.5, 0.9, 0.9], handR: [-1.5, 1.0, 0.7] })], [0.45, posture(FLAT, { head: [-0.6, 0.15, 0.2] })], [0.6, FLAT], [2.1, FLAT], [2.5, PUSHED], [3, CROUCHED]];

/** The seconds in which the bar falls on it, by its own act: `barAt` in the rules has the bar at the same ones. */
const HITS = 0.62;
const CRASH: Keys = [
  [0, HANGING],
  // Every string goes; it looks up at what is coming.
  [0.3, posture(HANGING, { hips: [0, -0.35, -0.05], chest: [-0.1, 0, 0], head: [-0.8, 0, 0.15], jaw: [0.6], handL: [1.0, 3.3, 0.5], handR: [-1.0, 3.2, 0.5], footL: [0.12, 0.1, 0, 0.3, 0.4], footR: [0.12, -0.2, 0, 0.6, 0.4] })],
  [HITS, posture(FLAT, { hips: [0, -1.35, -0.7], lean: [1.0, 0, 0], chest: [0.5, 0, 0], head: [0.3, 0, 0], handL: [1.3, 0.6, 0.7], handR: [-1.3, 0.6, 0.8], cross: [0, 0.5, 0] })],
  [0.78, posture(FLAT, { cross: [0, 1, 0], skirt: [0.3, 0, 0] })], [0.95, posture(FLAT, { hips: [0, -1.55, -0.85], cross: [0, 3, 0] })], [1.1, FLAT], [1.75, FLAT],
  // One limb after another it props itself up, the wrong way round for whoever has ever stood.
  [1.95, posture(FLAT, { handL: [1.12, 0.32, 0.92], elbowL: [2.1, 2.6, -0.2], head: [-0.5, 0.2, -0.4] })], [2.15, posture(FLAT, { handL: [1.12, 0.32, 0.92], elbowL: [2.1, 2.6, -0.2], handR: [-1.08, 0.32, 0.74], elbowR: [-2.1, 2.6, -0.2], hips: [0, -1.35, -0.85] })],
  [2.45, posture(CROUCHED, { hips: [0, -0.8, -0.82], head: [-0.7, 0, 0.6] })], [2.62, posture(CROUCHED, { head: [-1.4, 0, -0.5], jaw: [0.7] })], [3, CROUCHED],
];

// ---------- Broken strings ----------
/** Reared back, both arms wound up behind it. */
const REARED = posture(CROUCHED, {
  hips: [0, -0.95, -0.72], lean: [0.5, 0, 0], chest: [0.1, 0, 0], head: [-0.7, 0, 0.35], jaw: [0.7], handL: [1.65, 2.5, -0.55], handR: [-1.65, 2.6, -0.55], elbowL: [2.4, 2.4, -1.4], elbowR: [-2.4, 2.4, -1.4], pointL: [0.6, 0.7, -0.3], pointR: [-0.6, 0.7, -0.3], palmL: [0, 0.2, 1], palmR: [0, 0.2, 1], big: [1.9, 1.9], curl: [0.05, 0.05],
});
const FLAILING = posture(CROUCHED, { hips: [0, -1.02, -0.6], lean: [0.95, 0, 0], chest: [0.2, 0, 0], head: [-1.1, 0, 0], jaw: [0.6], big: [1.8, 1.8], scarf: [-1, 1], skirt: [0.4, -0.3, 0] });
const [LASHES, RESTS] = [0.85, 2.4];
const FLAIL: Keys = [[0, CROUCHED], [0.12, posture(CROUCHED, { hips: [0, -1.2, -0.7], head: [-0.9, 0, -0.2] })], [0.5, REARED], [0.72, posture(REARED, { chest: [-0.1, 0, 0], head: [-0.6, 0, -0.35] })], [LASHES + 0.05, FLAILING], [RESTS - 0.1, FLAILING], [2.62, posture(PUSHED, { hips: [0, -1.4, -0.7], head: [-0.75, 0, 0.3] })], [2.95, posture(PUSHED, { hips: [0, -1.35, -0.75], head: [-0.85, 0, 0.2] })], [3.2, CROUCHED]];
function flail(t: number, { way }: Moment): Posture {
  const p = between(FLAIL, t);
  const on = smooth(LASHES - 0.08, LASHES + 0.08, t) * (1 - smooth(RESTS - 0.12, RESTS + 0.1, t));
  if (on === 0) return p;
  // The arms go over it like the sails of a mill, one after the other, and the legs run under it.
  const arm = (w: 1 | -1, at: number): Three => {
    const a = t * 11 + at;
    return [w * (1.35 + 0.45 * Math.sin(a * 0.5)), 1.75 + 0.85 * Math.sin(a), 0.75 + 1.15 * Math.cos(a)];
  };
  const step = (offset: number): readonly [number, number] => {
    const k = (way / PACE + offset) % 1;
    return [0.4 * Math.cos(k * TAU), 0.24 * Math.max(0, -Math.sin(k * TAU))];
  };
  const foot = (base: Foot, [z, y]: readonly [number, number]): Foot => [base[0], base[1] + z, y, base[3], base[4]];
  const roll = Math.sin(t * 11);
  return posture(p, {
    handL: mix(p.handL, arm(1, 0), on), handR: mix(p.handR, arm(-1, Math.PI), on), aim: [1, 1], pointL: mix(p.pointL, [0.75, 0.05, 0.65], on), pointR: mix(p.pointR, [-0.75, 0.05, 0.65], on), footL: foot(p.footL, step(0)), footR: foot(p.footR, step(0.5)),
    chest: plus(p.chest, [0, 0.45 * roll * on, 0.15 * roll * on]), head: plus(p.head, [0, -0.45 * roll * on, 0.3 * Math.sin(t * 17) * on]), jaw: [p.jaw[0] + 0.2 * on * Math.sin(t * 31)],
  });
}

// ---------- Leaping ----------
const LANDS = ATTACKS.drop.lands;
const COILED = posture(CROUCHED, { hips: [0, -1.38, -0.95], lean: [1.2, 0, 0], head: [-1.35, 0, 0], jaw: [0.1], handL: [0.9, 0.3, 0.6], handR: [-0.9, 0.3, 0.55], big: [1.3, 1.3] });
const SPREAD = posture(CROUCHED, { hips: [0, -0.7, -0.6], lean: [1.35, 0, 0], head: [-0.9, 0, 0], jaw: [0.7], footL: [0.9, -0.9, 0.3, 1.2, 0.8], footR: [0.9, -1.0, 0.3, 1.2, 0.8], handL: [1.6, 1.0, 1.0], handR: [-1.6, 1.0, 1.0], big: [2, 2], fan: [1.1, 1.1], skirt: [0.9, 0, 0], scarf: [-1.2, 1] });
const POUNCE: Keys = [
  [0, CROUCHED], [0.3, COILED], [0.6, posture(COILED, { hips: [0, -1.42, -1.0] })], [0.78, posture(CROUCHED, { hips: [0, -0.7, -0.7], lean: [0.8, 0, 0], footL: [0.3, -0.7, 0, 1.9, 0.3], footR: [0.3, -0.9, 0, 1.9, 0.3], handL: [1.0, 1.0, 0.9], handR: [-1.0, 1.0, 0.9] })],
  [1.2, SPREAD], [LANDS - 0.04, SPREAD], [LANDS + 0.06, posture(FLAT, { hips: [0, -1.5, -0.8], head: [-0.3, 0, 0], handL: [1.45, 0.55, 0.85], handR: [-1.4, 0.55, 1.05], big: [1.9, 1.9] })], [LANDS + 0.3, posture(FLAT, { hips: [0, -1.45, -0.8] })], [2.55, posture(FLAT, { hips: [0, -1.45, -0.8], head: [-1.0, 0.1, -0.1] })], [2.9, PUSHED], [3.2, CROUCHED],
];
function pounce(t: number): Posture {
  const p = between(POUNCE, t);
  const shiver = 0.02 * smooth(0.3, 0.6, t) * (1 - smooth(0.62, 0.7, t)) * Math.sin(t * 95);
  return posture(p, { lift: [dropped(t)], hips: plus(p.hips, [shiver, 0, 0]), chest: plus(p.chest, [swing(t, LANDS, 0.14), 0, swing(t, LANDS, 0.06, 11)]) });
}

// ---------- Calling the strings down ----------
/** On its hind legs, both hands up to where its own strings went. */
const BEGS = posture(CROUCHED, { hips: [0, -0.85, -0.55], lean: [0.12, 0, 0], chest: [-0.12, 0, 0], head: [-0.1, 0, 0], jaw: [0.55], handL: [1.05, 3.25, 0.3], handR: [-1.05, 3.25, 0.3], elbowL: [2.3, 2.2, 0], elbowR: [-2.3, 2.2, 0], pointL: [0.3, 1, 0.15], pointR: [-0.3, 1, 0.15], palmL: [0, -0.15, 1], palmR: [0, -0.15, 1], curl: [0.2, 0.2], claw: [0.7, 0.7], fan: [1, 1], play: [0.4, 0.4], big: [1.9, 1.9], footL: [0.42, 0.05, 0, 0.35, 0.6], footR: [0.46, -0.3, 0, 0.6, 0.6] });
const PLUCK: Keys = [[0, CROUCHED], [0.1, posture(CROUCHED, { hips: [0, -1.15, -0.8] })], [0.32, BEGS], [2.2, BEGS], [2.45, posture(PUSHED, { handL: [1.15, 0.32, 1.0], handR: [-1.1, 0.32, 0.9] })], [3, CROUCHED]];
function pluck(t: number): Posture {
  const p = between(PLUCK, t);
  const { marks, falls } = ATTACKS.strings;
  let [handL, handR, chest, head]: Three[] = [p.handL, p.handR, p.chest, p.head];
  marks.forEach((mark, i) => {
    const w = i % 2 ? -1 : 1;
    const up = t < mark ? 0 : Math.exp(-(t - mark) * 9) * smooth(mark, mark + 0.05, t);
    const down = smooth(mark + falls - 0.08, mark + falls + 0.01, t) * (1 - smooth(mark + falls + 0.03, mark + falls + 0.18, t));
    handL = plus(handL!, [-0.1 * down, (w > 0 ? 0.3 : -0.1) * up - 1.1 * down, 0.5 * down]);
    handR = plus(handR!, [0.1 * down, (w < 0 ? 0.3 : -0.1) * up - 1.1 * down, 0.5 * down]);
    chest = plus(chest!, [0.4 * down, 0, w * 0.18 * up]);
    head = plus(head!, [-0.2 * down, 0, -w * 0.4 * up]);
  });
  return posture(p, { handL: handL!, handR: handR!, chest: chest!, head: head! });
}

// ---------- The end of the spider ----------
const DIES: Keys = [[0, CROUCHED], [0.18, posture(CROUCHED, { hips: [0, -0.8, -0.8], head: [-1.5, 0.3, 0.4], jaw: [0.7], handR: [-1.3, 1.1, 0.8] })], [0.45, posture(FLAT, { hips: [0, -1.4, -0.8] })], [0.7, posture(PUSHED, { handL: [1.0, 0.8, 1.2], head: [-1.2, 0.1, -0.3] })], [1.0, posture(FLAT, { handL: [0.95, 1.2, 1.0], pointL: [0.1, 1, 0.2], palmL: [-0.2, 0, 1] })]];

const torn = (): number => 1;
/** The second at which each string snaps as the bar comes down. */
const SNAPS: Partial<Record<StringName, number>> = { WristL: 0.06, KneeL: 0.12, WristR: 0.1, KneeR: 0.18, ShoulderL: 0.24, Head: 0.32 };
Object.assign(MORE, {
  "hand-left": { seconds: ATTACKS.hand.seconds, loops: false, limp: true, posture: (t, { reach }) => mirror(flying(t, reach ?? ATTACKS.hand.reach)) },
  slip: { seconds: 2.4, loops: false, limp: false, posture: (t) => between(SLIP, t) },
  crash: { seconds: 3, loops: false, limp: false, posture: (t) => between(CRASH, t), cut: (name, t) => smooth(SNAPS[name] ?? 0.05, (SNAPS[name] ?? 0.05) + 0.16, t) },
  crouch: { seconds: MANNERS, loops: true, limp: false, posture: crouch, cut: torn },
  crawl: { seconds: 0.6, loops: true, limp: false, posture: (_, moment) => crawl(moment), cut: torn },
  flail: { seconds: 3.2, loops: false, limp: false, posture: flail, cut: torn },
  pounce: { seconds: ATTACKS.drop.seconds, loops: false, limp: false, posture: pounce, cut: torn },
  pluck: { seconds: ATTACKS.strings.seconds, loops: false, limp: false, posture: pluck, cut: torn },
  sprawl: { seconds: 3, loops: false, limp: false, posture: (t) => between(SPRAWL, t), cut: torn },
  "death-low": {
    seconds: 3, loops: false, limp: false, cut: torn,
    posture: (t) => {
      const [low, high, k] = [between(DIES, t), posture(between(DEATH, t), GONE_UP), smooth(1.0, 1.4, t)];
      return k === 0 ? low : k === 1 ? high : (Object.fromEntries(Object.keys(HANGING).map((name) => [name, mix(low[name as keyof Posture] as readonly number[], high[name as keyof Posture] as readonly number[], k)])) as unknown as Posture);
    },
  },
} satisfies typeof MORE);
