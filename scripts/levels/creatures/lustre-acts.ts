import { Quaternion, Vector3 } from "three";
import { ARMS, holdOf, LUSTRE, lustre, type LustreOwn } from "../../../src/levels/foes/lustre";
import { clamp, type Foe } from "../../../src/levels/world";
import { type Act, lerp, type Moment, type Rig, smooth, through } from "../../arena/creatures/rig";
import { FLAT, LOWERED } from "./lustre-shape";
import { drift, ease, flow, stride, swing } from "./motion";

/** How the Lustre moves: six arms that hold on to the air as if it were a web, and a weight below them that swings after. */

const { tune } = lustre;
export const ACTS: Readonly<Record<string, Act>> = {
  idle: { seconds: 4, loops: true }, creep: { seconds: 1.3, loops: true }, lamp: { seconds: 5, loops: true },
  rise: { seconds: tune.rise, loops: false }, wake: { seconds: LUSTRE.wakes, loops: false }, windup: { seconds: tune.windup, loops: false }, volley: { seconds: tune.lunge, loops: false },
  rest: { seconds: tune.rest, loops: false }, stagger: { seconds: tune.stagger, loops: false }, lie: { seconds: LUSTRE.lies, loops: false }, right: { seconds: LUSTRE.rights, loops: false },
  climb: { seconds: LUSTRE.climbs, loops: false }, death: { seconds: 1, loops: false },
};

/** What its body must know beside its act: where its light lies, how much of it, which arms have lost their crystal and which are about to, and when its amber was hit. */
export interface Told {
  light: { ahead: number; left: number } | null;
  gathers: number;
  bare: readonly number[];
  cocked: readonly number[];
  jolt: number;
}
export function tells(foe: Foe<LustreOwn>, w: { zones: readonly { id: number; t: number; warn: number }[] }): Told {
  const { own } = foe;
  const [dx, dz] = own.light ? [own.light.x - foe.x, own.light.z - foe.z] : [0, 0];
  const [s, c] = [Math.sin(foe.heading), Math.cos(foe.heading)];
  const cocked = ARMS.map(() => 0);
  for (const { zone: id, arm } of own.falls) {
    const zone = w.zones.find((one) => one.id === id);
    if (zone && own.bare[arm]! > LUSTRE.grows * 0.5) cocked[arm] = smooth(0, zone.warn - LUSTRE.lets, zone.t);
  }
  return { light: own.light && { ahead: dx * s + dz * c, left: dx * c - dz * s }, gathers: own.gathers, bare: own.bare, cocked, jolt: own.jolt };
}
const ALONE: Told = { light: null, gathers: 0, bare: ARMS.map(() => 9), cocked: ARMS.map(() => 0), jolt: 9 };

/** How an arm is held, against the one to the side in the pictures: let down at its shoulder, bent further in at elbow and knee, its crystal against that, and swung to its left. */
type Held = readonly [shoulder: number, elbow: number, knee: number, drop: number, beside: number];
const HANGS: Held = [0, 0, 0, 0, 0];
/** A lamp like any other: its arms go out and curl up, and the crystals hang from them. */
const LAMP: Held = [0.95, -1.6, -1.35, 2, 0];
const STANDS: Held = [0.52, 0, 0, 0, 0];
/** Drawn up over it like a hand about to strike. */
const DRAWN: Held = [-0.62, 0.2, 0.35, -0.2, 0];
const POINTS: Held = [-0.16, -0.18, -0.12, 0.3, 0];
const DROOPS: Held = [0.24, 0.14, 0.1, -0.3, 0];
const FLIES: Held = [-0.5, -0.45, -0.3, 0, 0.12];
/** On its back, its knees over it, as spiders lie. */
const CURLS: Held = [0.74, 0.12, 0.34, 0, 0];
const CLENCH: Held = [0.6, 0.95, 1.05, 0, 0.1];
const between = (a: Held, b: Held, k: number): Held => a.map((v, n) => lerp(v, b[n]!, k)) as unknown as Held;
const plus = (a: Held, ...more: number[]): Held => a.map((v, n) => v + (more[n] ?? 0)) as unknown as Held;

const [UPRIGHT, SPIN] = [new Vector3(0, 1, 0), new Quaternion()];
function hold(rig: Rig, i: number, [shoulder, elbow, knee, drop, beside]: Held): void {
  const across = new Vector3(Math.cos(ARMS[i]!), 0, -Math.sin(ARMS[i]!));
  const bends = (bone: string, by: number): Quaternion => rig.turns[rig.at(bone)]!.setFromAxisAngle(across, by);
  bends(`arm${i}`, shoulder - LOWERED[i]!).premultiply(SPIN.setFromAxisAngle(UPRIGHT, beside));
  bends(`fore${i}`, elbow);
  bends(`shin${i}`, knee);
  bends(`drop${i}`, drop);
}

/** The arm as the pictures show it, out from its shoulder and up: its two long pieces, how long each is and how steep. */
const [[OUT, HIGH], [EO, EH], [PO, PH]] = [FLAT.shoulder, FLAT.elbow, FLAT.point];
const [UPPER, LOWER] = [{ long: Math.hypot(EO - OUT, EH - HIGH), steep: Math.atan2(EH - HIGH, EO - OUT) }, { long: Math.hypot(PO - EO, PH - EH), steep: Math.atan2(PH - EH, PO - EO) }];
/** How it has to be held so that its point comes to a place, with its elbow above the line there, or outside of it. */
function reaching(out: number, up: number, beside: number, above: boolean): Held {
  const [x, y] = [out - OUT, up - HIGH];
  const far = clamp(Math.hypot(x, y), Math.abs(UPPER.long - LOWER.long) + 0.02, (UPPER.long + LOWER.long) * 0.995);
  const line = Math.atan2(y, x);
  const opens = Math.acos((UPPER.long ** 2 + far ** 2 - LOWER.long ** 2) / (2 * UPPER.long * far));
  const first = line + (above ? opens : -opens);
  const second = Math.atan2(Math.sin(line) * far - Math.sin(first) * UPPER.long, Math.cos(line) * far - Math.cos(first) * UPPER.long);
  const shoulder = UPPER.steep - first;
  return [shoulder, LOWER.steep - second - shoulder, 0, 0, beside];
}
/** Three hold on while three go ahead, and those that hold are never neighbours. What holds stays where it is, by the way the hub has come. */
const [STRIDE, LIFTS] = [0.95, 0.3];
function creeping(i: number, { way, trod = way, speed }: Moment, own: number): Held {
  const fast = Math.hypot(speed.ahead, speed.left);
  // Whoever has just stopped was going ahead.
  const [ahead, left] = fast > 0.02 ? [speed.ahead / fast, speed.left / fast] : [1, 0];
  const phase = trod / STRIDE + (i % 2) / 2;
  const k = phase - Math.floor(phase);
  const goes = k < 0.5 ? null : stride((k - 0.5) * 2);
  const along = STRIDE * (goes ? lerp(-0.25, 0.25, goes.along) : 0.25 - k);
  const [s, c] = [Math.sin(ARMS[i]!), Math.cos(ARMS[i]!)];
  const [x, z] = [along * left, along * ahead];
  const [out, beside] = [PO + x * s + z * c, x * c - z * s];
  return reaching(Math.hypot(out, beside), PH + (goes ? LIFTS * goes.up : 0) + 0.02 * drift(own, i, 0.5), Math.atan2(beside, out), true);
}

/** Each arm answers a little after the one before it. */
const lateBy = (i: number, by = 0.045): number => ((i * 5) % 6) * by;

export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const { time, seed, speed, surge } = moment;
  const told = (moment.own as Told | undefined) ?? ALONE;
  const own = time + seed * 1.7;
  const held = holdOf(act, t);
  const aloft = act === "idle" || act === "creep" || act === "windup" || act === "volley" || act === "rest" || act === "lamp";
  const sway = aloft ? (act === "lamp" ? 0.5 : 1) : 0;

  // ---- The hub, and what a hit does to all of it.
  const jolt = told.jolt < 0.7 ? Math.exp(-told.jolt * 6) : 0;
  const rings = jolt * Math.sin(told.jolt * 34);
  const lean = act === "creep" || act === "windup" || act === "volley" ? 1 : 0;
  let [up, nod, roll, twist] = [held.up + 0.035 * drift(own, seed, 0.35) * sway, held.tip, 0, 0.12 * drift(own, seed + 5, 0.16) * sway];
  if (act === "windup") up += through([[0, 0], [0.22, -0.1], [0.7, 0.14], [tune.windup, 0.1]], t);
  // Each time an arm lets go the rest of it springs up a little.
  const lets = Math.min(...told.bare);
  up += (lets < 0.5 ? 0.06 * Math.exp(-lets * 7) * Math.sin(lets * 22) : 0);
  if (act === "volley") up += 0.1 * (1 - smooth(0, 0.5, t));
  if (act === "rest") up += through([[0, 0], [0.35, -0.09], [0.8, 0.02], [tune.rest, 0]], t);
  if (act === "rise") up += 1.5 * (1 - ease(0.05, 0.85, t)) - 0.12 * through([[0.62, 0], [0.86, 1], [tune.rise, 0]], t);
  if (act === "wake") up += 0.07 * through([[0.1, 0], [0.24, -1], [0.45, 0.4], [0.75, -0.7], [1.1, 0.8], [1.3, 0]], t);
  const pulls = act === "climb" ? Math.sin(t * 12.6 - 1.2) : 0;
  nod += 0.05 * drift(own, seed + 1, 0.3) * sway + lean * 0.05 * (speed.ahead / tune.speed) - 0.012 * (surge?.ahead ?? 0) + rings * 0.16;
  roll += 0.05 * drift(own, seed + 2, 0.27) * sway - lean * 0.05 * (speed.left / tune.speed) + 0.012 * (surge?.left ?? 0) + rings * 0.09 + 0.1 * pulls * smooth(0.2, 0.4, t);
  if (act === "wake") roll += 0.09 * Math.sin(t * 24) * smooth(0, 0.2, t) * (1 - smooth(0.5, 1, t));
  if (act === "windup") twist += 0.02 * Math.sin(t * 60) * smooth(0.5, 1, t);
  if (act === "stagger" || act === "lie") twist += 0.35 * smooth(0, 0.6, act === "lie" ? 1 : t);
  rig.move("body", 0, up, 0).turn("body", nod, twist, roll);
  if (act === "rise") rig.size("body", lerp(0.35, 1, smooth(0, 0.3, t)));

  // ---- Its amber: it hangs, so it comes after everything else, and leans towards where its light goes.
  const [toF, toL] = told.light && told.gathers > 0 ? [told.light.ahead, told.light.left].map((far) => 0.62 * told.gathers * Math.atan2(far, 4.2)) as [number, number] : [0, 0];
  const swings = (sway + 0.4) * 0.09;
  const back = act === "stagger" ? 0.7 * Math.sin(t * 9) : act === "right" ? -0.8 * swing((s) => smooth(0.2, 0.5, s), t, { hz: 2.2 }) + 0.8 * smooth(0.2, 0.5, t) : 0;
  // On its back the short chain does not hold it up: it leans against the bowl.
  const over = act === "lie" || act === "death" ? 0.42 + 0.2 * Math.exp(-t * 3) * Math.sin(t * 13) + 0.05 * Math.sin(t * 5.1) : act === "right" ? 0.42 * (1 - smooth(0.1, 0.4, t)) : act === "stagger" ? 0.42 * smooth(0.35, 0.6, t) : 0;
  rig.turn("gem", -nod * (aloft ? 0.8 : 0) - toF + swings * drift(own - 0.35, seed + 1, 0.62) + rings * 0.7 + back + over * 0.8, own * (aloft ? 0.25 : 0), toL - roll * 0.6 + swings * drift(own - 0.35, seed + 2, 0.55) + jolt * 0.5 * Math.cos(told.jolt * 25) + over * 0.5);
  rig.size("gem", 1 + 0.1 * told.gathers * (0.6 + 0.4 * Math.sin(time * 9)) + 0.12 * jolt);
  rig.turn("beads", -nod * (aloft ? 0.7 : 0) + 0.12 * drift(own, seed + 8, 0.8) * sway + rings * 0.5, 0, -roll * 0.7 + 0.12 * drift(own, seed + 9, 0.7) * sway + 0.15 * pulls);
  // Its candles go out as it falls, and catch again one breath before it hangs.
  const burns = act === "stagger" ? 1 - smooth(0.05, 0.3, t) : act === "lie" || act === "right" || act === "death" ? 0 : act === "climb" ? smooth(0.7, 1.1, t) : act === "rise" ? smooth(0.5, 0.9, t) : 1;
  const flares = 1 + 0.16 * Math.sin(own * 17) + 0.1 * Math.sin(own * 29.3) + 0.9 * told.gathers + (act === "wake" ? 1.2 * through([[0.1, 0], [0.4, 1], [1.2, 0]], t) : 0);
  rig.size("flames", burns < 0.02 ? 0.001 : 1, Math.max(0.001, burns * flares), burns < 0.02 ? 0.001 : 1).move("flames", 0, 0.1 * burns * (flares - 1) * 0.3, 0);

  // ---- Its arms.
  if (act === "creep") ARMS.forEach((_, i) => hold(rig, i, creeping(i, moment, own)));
  else if (act === "climb") {
    ARMS.forEach((_, i) => {
      // From where it stands it takes its chain, three arms at a time, and hauls itself up hand over hand.
      const later = t - lateBy(i, 0.02);
      const grips = smooth(0, 0.3, later) * (1 - smooth(1.15, 1.6, later));
      const hand = Math.sin(t * 12.6 - 1.2 + (i % 2 ? Math.PI : 0));
      hold(rig, i, between(between(STANDS, HANGS, smooth(0.6, 1.2, t)), reaching(0.1, 2.3 + 0.36 * hand, 0, false), grips));
    });
  } else ARMS.forEach((heading, i) => hold(rig, i, armAt(act, t, i, heading, own, seed)));

  // Whatever it does: the arm that is about to let go is drawn up, and springs back without its crystal.
  ARMS.forEach((_, i) => {
    const [cock, bare] = [told.cocked[i]!, told.bare[i]!];
    if (aloft && act !== "creep" && (cock > 0 || bare < 0.8)) {
      const springs = bare < 0.8 ? 0.55 * Math.exp(-bare * 5) * Math.cos(bare * 15) : 0;
      const across = new Vector3(Math.cos(ARMS[i]!), 0, -Math.sin(ARMS[i]!));
      rig.turns[rig.at(`arm${i}`)]!.premultiply(SPIN.setFromAxisAngle(across, -0.42 * cock * (1 - (bare < 0.8 ? 1 : 0)) - springs));
      rig.turns[rig.at(`shin${i}`)]!.multiply(SPIN.setFromAxisAngle(across, 0.5 * cock - 0.7 * springs));
    }
    const grown = bare < LUSTRE.grows ? smooth(LUSTRE.grows * 0.35, LUSTRE.grows, bare) : 1;
    rig.size(`drop${i}`, Math.max(0.001, grown) * (1 + 0.35 * cock));
  });
}
function armAt(act: string, t: number, i: number, heading: number, own: number, seed: number): Held {
  const later = t - lateBy(i);
  // Never quite still: each feels about in the air on its own.
  const feels = (much: number, hz = 0.3): Held => [0.07 * much * drift(own, i + seed, hz), 0.09 * much * drift(own, i + 9, hz * 1.2), 0.1 * much * drift(own - 0.2, i + 9, hz * 1.2), 0.12 * much * drift(own - 0.4, i, 0.7), 0.06 * much * drift(own, i + 4, hz)];
  switch (act) {
    case "lamp": return plus(LAMP, 0, 0, 0, 0.05 * drift(own, i, 0.4), 0);
    case "wake": {
      // One arm after the other uncurls, feels for the air, and takes hold.
      const at = 0.12 + ((i * 5) % 6) * 0.12;
      const k = smooth(at, at + 0.4, t);
      const reaches = Math.sin(k * Math.PI);
      return plus(between(LAMP, HANGS, k), -0.45 * reaches, 0.1 * reaches, -0.35 * reaches, 0, 0.12 * Math.sin(t * 20 + i) * (1 - k) * smooth(0, 0.15, t));
    }
    case "rise": {
      const k = smooth(0.35, 0.85, later);
      return plus(between([-0.55, 0.5, 0.9, 0, 0], HANGS, k), -0.16 * Math.sin(smooth(0.7, 1.2, later) * Math.PI));
    }
    case "windup": {
      const k = flow([[0, 0], [0.12, -0.18], [0.55, 1.06], [0.75, 1], [0.95, 1], [tune.windup, 0.12]], later * 1.06);
      const aims = smooth(0.86, tune.windup, t);
      const shivers = 0.03 * smooth(0.45, 0.7, t) * Math.sin(t * 52 + i * 2);
      return plus(between(between(HANGS, DRAWN, k), POINTS, aims), shivers, 0, -shivers * 2, shivers * 2);
    }
    case "volley": return plus(POINTS, ...feels(0.7, 0.8));
    case "rest": {
      const k = through([[0, 0], [0.4, 1], [1, 0.85], [tune.rest, 0]], Math.max(0, later));
      const away = act === "rest" ? 1 - smooth(0, 0.3, t) : 0;
      return plus(between(between(HANGS, DROOPS, k), POINTS, away), ...feels(1));
    }
    case "stagger": {
      const k = through([[0, 0], [0.1, -0.35], [0.38, 1], [0.6, 0.55]], t);
      const flails = smooth(0.08, 0.25, t);
      const down = smooth(0.34, 0.58, t);
      return plus(between(between(HANGS, FLIES, k), CURLS, down), 0.22 * flails * Math.sin(t * 23 + i * 2.1) * (1 - down), 0.3 * flails * Math.sin(t * 19 + i * 1.3) * (1 - down), 0.3 * flails * Math.sin(t * 27 + i) * (1 - down), 0, 0.14 * flails * Math.sin(t * 17 + i * 3) * (1 - down));
    }
    case "lie": {
      // The blow bounces through its arms; then they kick, wildly at first, then in tired fits, and harder again before it gets up.
      const shock = Math.exp(-t * 5) * Math.sin(t * 21 + i);
      const fits = 0.3 + 0.7 * Math.max(0, Math.sin(t * 2.6 + 0.9)) ** 2 * (1 - smooth(1.2, 2, t)) + 0.8 * smooth(2.3, 2.9, t);
      const kicks = Math.sin(own * 9 + i * 2.2) * 0.6 + Math.sin(own * 5.3 + i * 1.1) * 0.4;
      const next = Math.sin(own * 9 + i * 2.2 - 0.9) * 0.6 + Math.sin(own * 5.3 + i * 1.1 - 0.7) * 0.4;
      const low = 0.14 * Math.max(0, Math.cos(heading));
      return plus(CURLS, low + 0.1 * shock + 0.17 * fits * kicks, 0.3 * shock + 0.42 * fits * next, 0.35 * shock + 0.5 * fits * next, 0.3 * next * fits, 0.12 * fits * kicks);
    }
    case "right": {
      const push = Math.sin(smooth(0, 0.32, t) * Math.PI);
      const over = smooth(0.24, 0.62, later + 0.1);
      const bends = through([[0.5, 0], [0.62, 1], [LUSTRE.rights, 0]], t);
      return plus(between(CURLS, STANDS, over), -0.3 * push - 0.2 * bends, -0.3 * push + 0.3 * bends, -0.4 * push, 0, 0);
    }
    case "death": {
      const k = through([[0, 0], [0.1, -0.35], [0.34, 1.05], [0.5, 1]], later * 1.1);
      return plus(between(CURLS, CLENCH, k), 0, 0.04 * Math.sin(t * 40 + i) * (1 - smooth(0.3, 0.7, t)));
    }
    default: return plus(HANGS, ...feels(1));
  }
}
