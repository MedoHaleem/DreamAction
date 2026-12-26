import { Quaternion, Vector3 } from "three";
// All rules first: they know one another in a circle, which only opens from this end.
import "../../../src/levels/foes";
import { CASE, pulled, stanceOf, TRUNK, trunk } from "../../../src/levels/foes/trunk";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Creature, type Glow, lerp, type Moment, type Rig, smooth, through } from "../../arena/creatures/rig";
import { AJAR, type Arm, ARMS, BONES, FINGERS, HINGE, STRIDE, theParts } from "./trunk-form";

export { effects } from "./trunk-effects";

/**
 * The Trunk: a piece of luggage that gets up on four gloved arms. Where its case and lid are in each act is written with
 * its rules, in `stanceOf`, because shots bounce off one and not off the other; here are its arms, its rags and its habits.
 */

const TURN = Math.PI * 2;
const DEGREE = Math.PI / 180;
const share = (x: number): number => x - Math.floor(x);
/** 0 at both ends, 1 in the middle. */
const hump = (from: number, to: number, x: number): number => Math.sin(Math.PI * Math.min(1, Math.max(0, (x - from) / (to - from))));
const between = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
/** Fades out from 1, `half` seconds to the half. */
const fades = (t: number, half: number): number => 2 ** (-Math.max(0, t) / half);

// ---------- Case, lid and rags ----------

/** What its body does beyond the numbers the rules know: small, so that a shot still meets what is seen. */
interface More {
  up?: number;
  forth?: number;
  nod?: number;
  turn?: number;
  tip?: number;
  gape?: number;
  /** Radians by which the rags blow back. */
  flows?: number;
}
/**
 * The hasp. As long as the lid protects the lock its tongue is let out over all of the lock, like a shield, and has its end on
 * the wall of the case whatever the lid does; as the lid flies up, it snaps back to its own size and dangles.
 */
const [TONGUE, SHIELD] = [{ up: 0.82, ahead: 0.286, long: 0.1 }, { up: 0.505, ahead: 0.312, wide: 2.5 }] as const;
function hasped(rig: Rig, open: number): void {
  const over = 1 - smooth(9, TRUNK.bare, open);
  const lid = (AJAR - open) * DEGREE;
  const [y, z] = [TONGUE.up - HINGE[1], TONGUE.ahead - HINGE[2]];
  const [up, ahead] = [HINGE[1] - pulled(open) + y * Math.cos(lid) - z * Math.sin(lid), HINGE[2] + y * Math.sin(lid) + z * Math.cos(lid) + 0.012 * over];
  const [down, out] = [up - SHIELD.up, SHIELD.ahead - ahead];
  rig.move("hasp", 0, 0, 0.012 * over);
  rig.turn("hasp", lerp(Math.max(0, open - AJAR) * 0.45 * DEGREE, -Math.atan2(out, down) - lid, over));
  rig.size("hasp", lerp(1, SHIELD.wide, over), lerp(1, Math.hypot(down, out) / TONGUE.long, over), 1);
}
function stands(rig: Rig, act: string, t: number, time: number, { up = 0, forth = 0, nod = 0, turn = 0, tip = 0, gape = 0, flows = 0 }: More = {}): number {
  const own = stanceOf(act, t);
  const lean = own.nod + nod;
  rig.move("case", 0, own.up + up, own.forth + forth);
  rig.turn("case", lean * DEGREE, turn, tip);
  const open = Math.max(0, own.gape + gape);
  rig.move("lid", 0, -pulled(open), 0);
  rig.turn("lid", (AJAR - open) * DEGREE);
  hasped(rig, open);
  const wide = smooth(10, 80, open);
  rig.move("heap", 0, 0.07 * wide + 0.006 * wide * Math.sin(time * 13), 0);
  rig.turn("heap", 0.05 * wide * Math.sin(time * 9), 0, 0.05 * wide * Math.sin(time * 7 + 1));
  const sway = Math.sin(time * 2.1);
  const hangs = Math.max(-0.5, Math.min(0.75, -lean * DEGREE * 0.55 - flows * 0.35));
  rig.turn("ragF", hangs * 0.4 - 0.05, 0, 0.05 * sway);
  rig.turn("ragF2", hangs * 0.8 - 0.1 + 0.07 * Math.sin(time * 2.9 + 1), 0, 0.06 * Math.sin(time * 2.4));
  rig.turn("ragL", flows * 0.5, 0, 0.1 + 0.09 * sway + flows * 0.35);
  rig.turn("ragR", flows * 0.5, 0, -0.1 - 0.09 * Math.sin(time * 2.3 + 2) - flows * 0.35);
  return open;
}

// ---------- Arms ----------

interface Hand {
  /** Where the wrist goes, in its own metres over the ground. */
  at: Vec3;
  /** 0: lies flat on the ground, whatever the arm does. 1: hangs on the arm, `bend` degrees from standing out from it to lying along it at 90. */
  free?: number;
  bend?: number;
  /** Heel off the ground, in degrees; and a turn outwards. */
  heel?: number;
  out?: number;
  /** Degrees by which the fingers close; below 0 they stand up. Or one for each finger. */
  curl?: number | ((finger: number) => number);
  /** Where the elbow points; by itself outwards and back, as it is modelled. */
  pole?: Vec3;
}
const [spin, flatTurn, freeTurn, axis, spot, sized] = [new Quaternion(), new Quaternion(), new Quaternion(), new Vector3(), new Vector3(), new Vector3()];

function hold(rig: Rig, arm: Arm, { at, free = 0, bend = 0, heel = 0, out = 0, curl = 0, pole }: Hand): void {
  const { name, shoulder, elbow, wrist, yaw, side } = arm;
  const bow: Vec3 = [0, 1, 2].map((k) => elbow[k]! + (elbow[k]! - (shoulder[k]! + wrist[k]!) / 2) * 4) as unknown as Vec3;
  // A heel comes up over the knuckles, and the fingers stay behind on the ground.
  const tips = Math.max(0, heel) * (1 - free);
  const bent = (n: number): number => (typeof curl === "number" ? curl : curl(n));
  // Fingers that close on the ground lift the hand off it.
  const fist = Math.max(0, ...FINGERS.map(bent)) * (1 - free);
  rig.reach(`arm${name}`, `fore${name}`, wrist, [at[0], at[1] + 0.085 * Math.sin(tips * DEGREE) + 0.075 * Math.sin(fist * DEGREE), at[2]], pole ?? rig.point("case", bow));
  axis.set(Math.cos(yaw), 0, -Math.sin(yaw));
  rig.world(`fore${name}`).decompose(spot, spin, sized);
  flatTurn.setFromAxisAngle(new Vector3(0, 1, 0), out * side * DEGREE).multiply(freeTurn.setFromAxisAngle(axis, heel * DEGREE));
  flatTurn.premultiply(spin.invert());
  freeTurn.setFromAxisAngle(axis, bend * DEGREE);
  rig.turns[rig.at(`hand${name}`)]!.copy(flatTurn).slerp(freeTurn, free);
  for (const n of FINGERS) rig.turns[rig.at(`finger${name}${n}`)]!.setFromAxisAngle(axis, (bent(n) - tips * 0.8) * DEGREE);
}
/** Its own place on the ground: `wide` further out, `forth` further ahead, `up` off the ground. */
const home = ({ wrist, side }: Arm, wide = 0, forth = 0, up = 0): Vec3 => [wrist[0] + side * wide, wrist[1] + up, wrist[2] + forth];
/** Draws the arms in, or lets them out: 0 is none at all. */
const armed = (rig: Rig, { name }: Arm, k: number): void => void rig.size(`root${name}`, Math.max(0.01, k));
const right = ({ side }: Arm, [x, y, z]: Vec3): Vec3 => [x * side, y, z];
/** Which of its two front hands has the habit. */
const drums = (seed: number): number => (seed % 2 < 1 ? 1 : -1);
/** Four fingers fall one after the other, from the little one inwards; `t` runs from 0 to 1 for one roll. */
const roll = (t: number) => (n: number): number => -34 * hump(0.1 + (3 - n) * 0.13, 0.46 + (3 - n) * 0.13, t);

// ---------- The acts ----------

function hide(rig: Rig, t: number, { time, act }: Moment): void {
  stands(rig, act === "glows" ? act : "hide", t, time * 0.4);
  for (const arm of ARMS) armed(rig, arm, 0);
}
function rise(rig: Rig, t: number, { time, seed }: Moment): void {
  const air = 1 - smooth(0.7, 0.76, t);
  stands(rig, "rise", t, time, { tip: 0.07 * Math.sin(seed * 3) * smooth(0.2, 0.7, t) * air, turn: 0.04 * Math.sin((t - 0.74) * 30) * fades(t - 0.74, 0.07) * (1 - air), flows: 0.6 * smooth(0.25, 0.6, t) * air });
  for (const arm of ARMS) armed(rig, arm, 0);
}
function wake(rig: Rig, t: number, { time, seed }: Moment): void {
  // It looks out, first to one side and then to the other.
  const looks = drums(seed) * (hump(0.08, 0.24, t) - hump(0.24, 0.42, t));
  stands(rig, "wake", t, time, { up: 0.019 * Math.abs(looks), turn: 0.07 * looks, tip: 0.05 * looks + 0.03 * Math.sin(t * 40) * hump(0.42, 0.7, t) });
  for (const arm of ARMS) {
    const from = (arm.front ? 0.3 : 0.38) + (arm.side === drums(seed) ? 0 : 0.045);
    armed(rig, arm, smooth(from, from + 0.07, t));
    // Each shoots out sideways, stretches its fingers, and slaps down.
    const down = smooth(from + 0.08, from + 0.17, t);
    const stretched = right(arm, arm.front ? [0.74, 0.4, 0.3] : [0.6, 0.22, -0.4]);
    hold(rig, arm, { at: between(stretched, home(arm, 0.05 * (1 - smooth(0.62, 0.8, t))), down), free: 1 - down, bend: 62, curl: -20 * hump(from, from + 0.2, t) });
  }
}

function idle(rig: Rig, t: number, { time, seed, since = t, before }: Moment): void {
  const round = t / 2.4 + seed * 0.37;
  const breath = Math.sin(round * TURN);
  // What stops short tips forward over its hands, and rocks back.
  const stops = before?.act === "scuttle" ? fades(since, 0.09) * Math.sin(Math.min(1, since / 0.5) * TURN * 0.9) : 0;
  const itches = hump(0.06, 0.2, share(round));
  stands(rig, "idle", t, time, { up: 0.009 * breath - 0.03 * stops, forth: 0.05 * stops, nod: 1.6 * breath + 17 * stops, tip: 0.016 * Math.sin(round * TURN + 1) + 0.03 * itches * Math.sin(t * 34), gape: 1.2 * breath });
  for (const arm of ARMS) {
    // It drums its fingers: it has waited long enough.
    const taps = arm.front && arm.side === drums(seed) ? smooth(0.36, 0.4, share(round)) * (1 - smooth(0.86, 0.9, share(round))) : 0;
    const beat = share((share(round) - 0.38) / 0.16);
    hold(rig, arm, { at: home(arm, 0.02), curl: taps > 0 ? (n) => taps * roll(beat)(n) : 0 });
  }
}

/** For how much of a stride a hand stands. */
const STANDS = 0.27;

function scuttle(rig: Rig, t: number, { way, speed, seed, time }: Moment): void {
  const round = way / STRIDE + seed * 0.37;
  const fast = Math.min(1, Math.abs(speed.ahead) / 3.5);
  const wave = (from: number, times = 1): number => Math.cos((round - from) * TURN * times);
  // Front hands land, the case comes down on them; back hands land well forward, and push it off into the air.
  stands(rig, "scuttle", t, time, { up: (0.07 * wave(0.93) + 0.035) * fast, nod: 11 * fast * wave(0.12), forth: 0.02 * wave(0.5), tip: 0.045 * wave(0.05), turn: 0.05 * wave(0.3), gape: 2 * fast * wave(0.62), flows: 0.9 * fast });
  for (const arm of ARMS) {
    const lands = (arm.front ? 0 : 0.5) + (arm.side > 0 ? 0 : 0.11);
    const k = share(round - lands);
    const reach = (STANDS * STRIDE) / 2;
    const flies = Math.max(0, (k - STANDS) / (1 - STANDS));
    // It reaches a little too far and comes back with the ground, so that it does not slide as it lands.
    const z = k < STANDS ? reach - k * STRIDE : Math.min(lerp(-reach, reach + 0.06, smooth(0.05, 0.88, flies)), reach + (1 - k) * STRIDE);
    const up = k < STANDS ? 0 : (arm.front ? 0.13 : 0.1) * Math.sin(Math.PI * Math.min(1, flies / 0.96)) ** 0.8;
    const pushes = smooth(STANDS * 0.55, STANDS, k) * (1 - smooth(0, 0.25, flies));
    hold(rig, arm, {
      at: home(arm, 0.03, z + (arm.front ? -0.05 : -0.03), up + 0.03 * pushes), heel: 42 * pushes - 16 * hump(0.6, 1, flies), free: 0.75 * hump(0.02, 0.95, flies), bend: 58, ...(!arm.front && { pole: right(arm, [1.2, 1.1, -0.9]) }), curl: 32 * hump(0, 0.8, flies) - 30 * pushes,
    });
  }
}

function duck(rig: Rig, t: number, { time }: Moment): void {
  const shakes = Math.sin(t * 70) * fades(t, 0.05);
  stands(rig, "duck", t, time, { tip: 0.05 * shakes, turn: 0.03 * shakes });
  for (const arm of ARMS) hold(rig, arm, { at: home(arm, 0.07 * hump(0, 0.36, t)), curl: 14 * hump(0, 0.3, t) });
}

/** Up in the air on its hind arms, claws spread. */
const claws = (arm: Arm, shiver: number): Hand => ({ at: right(arm, [0.62 + 0.012 * shiver, 1.0 + 0.01 * shiver, 0.02]), free: 1, bend: 68, curl: (n) => 30 + n * 5 + 6 * shiver });

function windup(rig: Rig, t: number, { time }: Moment): void {
  const strain = smooth(0.36, 0.62, t);
  const shiver = strain * Math.sin(time * 74);
  stands(rig, "windup", t, time, { tip: 0.014 * shiver, turn: 0.012 * Math.sin(time * 61) * strain, gape: 2.5 * shiver });
  for (const arm of ARMS) {
    if (!arm.front) {
      // The hind hands step together under it, one after the other, and then carry it all.
      const from = arm.side > 0 ? 0.05 : 0.1;
      const steps = smooth(from, from + 0.12, t);
      hold(rig, arm, { at: home(arm, 0.05 * steps, 0.05 * steps, 0.05 * hump(from, from + 0.12, t)), curl: -6 * strain, pole: right(arm, [1, 0.7, -1.2]) });
      continue;
    }
    // They push off the ground, swing out wide and arrive a little later than the case.
    const from = arm.side > 0 ? 0.15 : 0.175;
    const k = smooth(from, from + 0.23, t);
    const { at, bend, curl } = claws(arm, shiver);
    const swings = hump(from, from + 0.25, t);
    const [x, y, z] = between(home(arm, 0.04), at, k);
    const past = 0.05 * hump(from + 0.18, from + 0.36, t);
    hold(rig, arm, { at: [x + arm.side * 0.1 * swings, y + past, z + 0.1 * swings], free: smooth(from, from + 0.1, t), bend: lerp(80, bend!, k), curl: (n) => k * (curl as (n: number) => number)(n) - 25 * swings, heel: 30 * smooth(0.12, 0.2, t) });
  }
}

/** Flat on its belly, all four arms away from it. */
const spread = (arm: Arm): Vec3 => right(arm, arm.front ? [0.7, 0.07, 0.36] : [0.5, 0.07, -0.42]);

function pounce(rig: Rig, t: number, { time, seed }: Moment): void {
  stands(rig, "pounce", t, time, { flows: 0.9 * smooth(0, 0.12, t), turn: 0.05 * Math.sin(seed), tip: 0.06 * Math.sin(seed * 5) * hump(0, 0.42, t) });
  for (const arm of ARMS) {
    const lands = smooth(0.29, 0.42, t);
    if (arm.front) {
      // To both sides of the mouth, never before it: first flung wide, then closing in on whoever stands between them.
      const beside = rig.point("case", right(arm, [lerp(0.62, 0.5, smooth(0.16, 0.3, t)), 0.74, 0.44]));
      const grabs = between(claws(arm, 0).at, beside, smooth(0.02, 0.15, t));
      hold(rig, arm, { at: between(grabs, right(arm, [0.62, 0.09, 0.44]), lands), free: 1 - smooth(0.34, 0.42, t), bend: lerp(68, 60, smooth(0, 0.15, t)), curl: lerp(30, 4, smooth(0, 0.1, t)) + 40 * smooth(0.16, 0.3, t) * (1 - lands), pole: right(arm, [1.2, 0.5, 0.1]) });
      continue;
    }
    // The hind arms push until they are straight, trail behind, and come down last.
    const trails = right(arm, [0.33, 0.24 + 0.05 * Math.sin(t * 20 + arm.side), -0.62]);
    const pushed = between(home(arm, 0.05, 0.05), home(arm, 0.05, -0.32), smooth(0, 0.08, t));
    const flies = smooth(0.06, 0.18, t);
    hold(rig, arm, { at: between(between(pushed, trails, flies), spread(arm), smooth(0.31, 0.42, t)), heel: 55 * smooth(0, 0.08, t) * (1 - lands), free: flies * (1 - lands), bend: 86, curl: 20 * flies * (1 - lands), pole: right(arm, [1, 0.6, -1]) });
  }
}

function sprawl(rig: Rig, t: number, { time, seed }: Moment): void {
  const lies = 1 - smooth(0.8, 0.95, t);
  const wobble = Math.sin(t * 15) * fades(t - 0.1, 0.16) * smooth(0.02, 0.1, t);
  stands(rig, "sprawl", t, time, { up: 0.019 * Math.abs(wobble), tip: 0.05 * wobble * Math.cos(seed * 2), turn: 0.05 * wobble, gape: 4 * lies * Math.sin(t * 11) * smooth(0.5, 0.6, t), flows: 0.5 * fades(t, 0.08) });
  for (const arm of ARMS) {
    const late = arm.front ? (arm.side === drums(seed) ? 0 : 0.05) : 0.03;
    const slides = between(right(arm, arm.front ? [0.62, 0.09, 0.44] : [0.5, 0.07, -0.42]), spread(arm), smooth(0, 0.1, t));
    // The hands bounce, twitch while it is dazed, and are then set under it again, one after the other.
    const from = 0.76 + late * 2.2;
    const back = smooth(from, from + 0.13, t);
    const [x, y, z] = between(slides, home(arm, 0.03), back);
    const twitch = arm.front ? hump(0.5 + late * 3, 0.62 + late * 3, t) : 0;
    hold(rig, arm, { at: [x, y + 0.07 * hump(late, 0.13 + late, t) + 0.07 * hump(from, from + 0.13, t), z], out: 28 * (1 - back), heel: 12 * hump(late, 0.14 + late, t), curl: (n) => 22 * twitch * (n % 2 ? 1 : -1) - 26 * hump(late, 0.2, t) });
  }
}

/** Clamped on to his coat, both hands in it: it hauls back three times, each time harder. */
function hangs(rig: Rig, t: number, { time, seed }: Moment): void {
  const pull = hump(0.13, 0.33, t) - hump(0.35, 0.61, t) * 1.1 + hump(0.63, 0.89, t) * 1.3;
  const chews = Math.sin(t * 52) * smooth(0.15, 0.22, t);
  stands(rig, "hold", t, time, { turn: 0.17 * pull * drums(seed), tip: 0.11 * pull * drums(seed), gape: 1.6 * chews });
  for (const arm of ARMS) {
    if (arm.front) {
      const grip = rig.point("case", right(arm, [0.23, 0.74, 0.46]));
      const k = smooth(0, 0.08, t);
      hold(rig, arm, { at: between(right(arm, [0.42, 0.72, 0.52]), [grip[0], grip[1] + 0.02, Math.max(grip[2], 0.42)], k), free: 1, bend: 84, curl: lerp(-12, 62, smooth(0.03, 0.09, t)), pole: right(arm, [1.2, 0.5, 0.1]) });
      continue;
    }
    // The hind hands skid forward a little with each haul, and are set back.
    const n = arm.side > 0 ? hump(0.14, 0.4, t) + hump(0.64, 0.9, t) : hump(0.36, 0.66, t);
    hold(rig, arm, { at: between(right(arm, [0.33, 0.12, -0.45]), home(arm, 0.08, 0.06 * n, 0), smooth(0, 0.09, t)), heel: 14 * n, curl: -8, pole: right(arm, [1, 0.6, -1]) });
  }
}

function gulp(rig: Rig, t: number, { time, seed }: Moment): void {
  const swallows = hump(0.36, 0.62, t);
  stands(rig, "gulp", t, time, { tip: 0.05 * Math.sin(t * 30) * swallows, turn: 0.04 * Math.sin(t * 21) * swallows, flows: 0.6 * hump(0.24, 0.44, t) });
  for (const arm of ARMS) {
    const wipes = arm.side === drums(seed);
    if (!arm.front) {
      const [from, step] = [arm.side > 0 ? 0.04 : 0.09, hump(arm.side > 0 ? 0.04 : 0.09, arm.side > 0 ? 0.16 : 0.21, t)];
      hold(rig, arm, { at: home(arm, 0.06 * (1 - smooth(0.6, 0.8, t)), 0.04 * smooth(from, from + 0.12, t) * (1 - smooth(0.6, 0.8, t)), 0.04 * step), heel: 14 * hump(0.28, 0.42, t), pole: right(arm, [1, 0.6, -1.2]) });
      continue;
    }
    // Both hands stuff it in from above, and slap down with the case.
    const from = rig.point("case", right(arm, [0.3, 0.76, 0.42]));
    const high = right(arm, [0.5, 1.12, 0.06]);
    const lands = arm.side > 0 ? 0.35 : 0.375;
    const down = smooth(lands - 0.09, lands, t);
    const wide = 0.08 * (1 - smooth(0.5, 0.66, t));
    // Then it wipes its mouth with the back of one of them.
    const lifts = wipes ? smooth(0.5, 0.6, t) * (1 - smooth(0.84, 0.95, t)) : 0;
    const rim = rig.point("case", right(arm, [lerp(0.4, 0.13, smooth(0.6, 0.78, t)), 0.69, 0.36]));
    const at = between(between(between(from, high, smooth(0, 0.17, t)), home(arm, wide), down), rim, lifts);
    hold(rig, arm, { at, free: Math.max(1 - down, lifts), bend: lerp(78, 40, Math.max(smooth(0, 0.16, t) * (1 - down), lifts)), curl: lerp(62, 24, smooth(0, 0.14, t)) * (1 - down) + 48 * lifts + 14 * hump(lands, lands + 0.12, t) });
  }
}

/** He is gone, and it sits there on its hind edge with a piece of his coat, beating the air. */
function torn(rig: Rig, t: number, { time, seed }: Moment): void {
  const falls = smooth(0.76, 0.98, t);
  const beats = smooth(0.06, 0.2, t) * (1 - falls);
  const side = drums(seed);
  stands(rig, "torn", t, time, { tip: 0.1 * beats * Math.sin(t * 13) * side, turn: 0.09 * beats * Math.sin(t * 9) * side, gape: 5 * beats * Math.sin(t * 26) });
  for (const arm of ARMS) {
    if (!arm.front) {
      hold(rig, arm, { at: home(arm, 0.08 * (1 - falls), 0.04 * hump(0.1, 0.4, t), 0), curl: -10 * beats, pole: right(arm, [1, 0.7, -1.2]) });
      continue;
    }
    // Two wheels, half a turn apart.
    const a = t * 17 + (arm.side > 0 ? 0 : Math.PI);
    const wheel = right(arm, [0.6, 0.86 + 0.13 * Math.sin(a), 0.06 + 0.14 * Math.cos(a)]);
    const from: Vec3 = right(arm, [0.24, 0.84, 0.46]);
    hold(rig, arm, { at: between(between(from, wheel, smooth(0, 0.16, t)), home(arm, 0.03), smooth(0.8, 0.98, t)), free: 1 - smooth(0.86, 0.98, t), bend: 74 + 20 * Math.sin(a), curl: lerp(60, 8 + 18 * Math.sin(a + 1), smooth(0, 0.12, t)) * (1 - falls) });
  }
}

function flinch(rig: Rig, t: number, { time, seed }: Moment): void {
  const hit = through([[0, 0], [0.045, 1], [0.24, 0]], t);
  const side = drums(seed * 1.7);
  stands(rig, "flinch", t, time, { turn: 0.13 * side * hit, tip: 0.1 * side * hit });
  for (const arm of ARMS) hold(rig, arm, { at: home(arm, 0.02 + 0.03 * hit, 0, arm.front && arm.side === side ? 0.07 * hump(0.02, 0.2, t) : 0), curl: 20 * hit });
}

function stagger(rig: Rig, t: number, { time, seed }: Moment): void {
  const side = drums(seed * 1.3);
  // Which of the hind hands it stands on changes twice, and with it the way it tips.
  const teeters = smooth(0.04, 0.16, t) * (1 - smooth(0.42, 0.52, t));
  const shakes = hump(0.62, 0.92, t) * Math.sin(t * 58);
  stands(rig, "stagger", t, time, { turn: side * (0.2 * teeters * Math.cos(t * 13) + 0.09 * shakes), tip: side * (0.2 * teeters * Math.sin(t * 15 + 0.4) + 0.04 * shakes), flows: 0.7 * hump(0.44, 0.64, t) });
  for (const arm of ARMS) {
    if (!arm.front) {
      // It catches itself: two quick steps back, and home again when it lies on its hands once more.
      const [a, b] = arm.side === side ? [0.05, 0.7] : [0.17, 0.78];
      const out = smooth(a, a + 0.12, t) - smooth(b, b + 0.12, t);
      hold(rig, arm, { at: home(arm, 0.1 * out, -0.11 * out, 0.06 * (hump(a, a + 0.12, t) + hump(b, b + 0.12, t))), heel: 18 * hump(a, a + 0.14, t) + 24 * hump(0.44, 0.6, t), pole: right(arm, [1, 0.6, -1.2]) });
      continue;
    }
    // Its arms wheel backwards for a hold that is not there, one after the other, and then catch the whole weight.
    const lands = arm.side === side ? 0.53 : 0.555;
    const thrown = smooth(0, 0.1, t) * (1 - smooth(lands - 0.11, lands, t));
    const a = -t * 21 + (arm.side === side ? 0 : Math.PI);
    const up = right(arm, [0.68, 0.92 + 0.19 * Math.sin(a), 0.02 + 0.2 * Math.cos(a)]);
    const back = arm.side === side ? 0.72 : 0.8;
    const steps = smooth(back, back + 0.11, t);
    const wide = home(arm, 0.13 * (1 - steps), 0.08 * (1 - steps), 0.05 * hump(back, back + 0.11, t));
    hold(rig, arm, { at: between(t < 0.3 ? home(arm) : wide, up, thrown), free: thrown, bend: 55 + 25 * Math.sin(a + 0.8), curl: -16 * thrown + 20 * hump(lands, lands + 0.14, t) });
  }
}

const GROUND = 0.03;
function death(rig: Rig, t: number, { time, seed }: Moment): void {
  const side = drums(seed);
  const jolt = hump(0, 0.16, t);
  const drop = smooth(0.09, 0.27, t);
  const [up, tips] = [lerp(-0.05 + 0.13 * jolt, -CASE.low + 0.012, drop) + 0.035 * hump(0.27, 0.4, t), side * (0.13 * jolt + 0.05 * smooth(0.2, 0.3, t))];
  rig.move("case", 0, up + 0.02 * smooth(0.2, 0.3, t), -0.05 * jolt).turn("case", lerp(6 - 20 * jolt, 0, drop) * DEGREE, 0.12 * side * smooth(0, 0.25, t), tips);
  // The lid is off its hinges: it flies back over itself and lands on its crown.
  const flies = Math.max(0, t - 0.05);
  const lands = 0.6;
  const k = Math.min(1, flies / lands);
  const high = 0.95 * 4 * k * (1 - k) * 0.55 - 0.15 * k * k;
  rig.move("lid", 0.1 * side * k, high + 0.04 * hump(lands, lands + 0.16, flies), -0.62 * k).turn("lid", (AJAR - 60 * smooth(0, 0.1, t) - 128 * smooth(0.05, 1, k)) * DEGREE, 0.4 * side * k, 0.14 * side * k);
  rig.turn("hasp", (60 * smooth(0, 0.1, t) + 40 * Math.sin(t * 20) * fades(t, 0.2)) * DEGREE);
  rig.move("heap", 0, 0.1 * jolt - 0.05 * smooth(0.2, 0.6, t), 0);
  rig.turn("ragF", 0.2, 0, 0.1 * Math.sin(time * 3)).turn("ragF2", 0.2).turn("ragL", 0, 0, -0.3 * drop).turn("ragR", 0, 0, 0.3 * drop);
  for (const arm of ARMS) {
    // The arms give way outwards and lie there with their palms up, and one hand drums its fingers a last time.
    const falls = smooth(0.06 + (arm.front ? 0 : 0.04), 0.3, t);
    const last = arm.front && arm.side === side;
    const [x, , z] = spread(arm);
    const rolls = last ? smooth(0.36, 0.4, t) * (1 - smooth(0.8, 0.84, t)) : 0;
    hold(rig, arm, {
      at: between(home(arm), [x * (last ? 0.96 : 1.02), 0.045 + GROUND, z], falls), out: 35 * falls,
      curl: last ? (n) => rolls * roll(share((t - 0.36) / 0.23))(n) + 16 * smooth(0.82, 0.95, t) : 34 * smooth(0.24, 0.55, t) + 10 * hump(0.05, 0.25, t),
    });
  }
}

const once = (act: string, seconds: number, pose: Pose) => [act, { seconds, loops: false, pose }] as const;
type Pose = (rig: Rig, t: number, moment: Moment) => void;
const { tune } = trunk;
const ACTS: Readonly<Record<string, { seconds: number; loops: boolean; pose: Pose }>> = {
  idle: { seconds: 2.4, loops: true, pose: idle },
  hide: { seconds: 5, loops: true, pose: hide },
  glows: { seconds: 5, loops: true, pose: hide },
  scuttle: { seconds: STRIDE / tune.speed, loops: true, pose: scuttle },
  ...Object.fromEntries([
    once("rise", tune.rise, rise), once("wake", TRUNK.wake, wake), once("duck", TRUNK.duck, duck), once("windup", tune.windup, windup), once("pounce", tune.lunge, pounce),
    once("sprawl", TRUNK.sprawl, sprawl), once("hold", TRUNK.snaps + TRUNK.snares, hangs), once("gulp", TRUNK.gulp, gulp), once("torn", TRUNK.torn, torn),
    once("flinch", tune.flinch, flinch), once("stagger", tune.stagger, stagger), once("death", 1.25, death),
  ]),
};

export const creature: Creature = {
  name: "trunk",
  height: 0.95,
  shadow: 0.52,
  bones: BONES,
  parts: theParts,
  acts: ACTS,
  // The hands go last.
  burns: [1, 0],
  pose: (rig, act, t, moment) => ACTS[act]?.pose(rig, t, moment),
  glow(act, t, { time, seed }): Glow {
    const { gape } = stanceOf(act, t);
    const ember = 1 + 0.14 * Math.sin(time * 6.1 + seed * 2) + 0.07 * Math.sin(time * 17 + seed);
    const open = smooth(TRUNK.bare, TRUNK.bare + 8, gape);
    const lit = (weak: number, threat: number, gone = 0): Glow => ({ weak, threat, gone });
    switch (act) {
      case "death": return lit(2 * (1 - smooth(0.1, 0.45, t)), 1.7 * (1 - smooth(0.1, 0.7, t)), Math.min(1, Math.max(0, (t - 0.72) / 0.53)));
      case "rise": return lit(0, 0.8 * ember, 1 - smooth(0, 0.18, t));
      case "windup": return lit(open * (1.4 + 0.15 * Math.sin(time * 40)), ember * lerp(1.4, 2.3, smooth(0.15, 0.45, t)));
      case "pounce": return lit(1.4, 2.3 * ember);
      case "hold": return lit(1.3, 1.8 * ember);
      case "hide": return lit(0, 1.3 * ember);
      case "glows": return lit(0, 1.6 * ember);
      default: return lit(open * (1.4 + 0.15 * Math.sin(time * 9)), ember * (1.4 + 0.4 * open));
    }
  },
};
/** A shot meets the case and the lid; the rules know where they are. */
export const loose = /^(root|arm|fore|hand|finger|rag)/;
