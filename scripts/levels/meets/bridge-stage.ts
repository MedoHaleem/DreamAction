import { byHead, stanceAt } from "../../../src/levels/foes/leviathan";
import { arrivesAt, meeting, RIVER as R } from "../../../src/levels/meets/bridge";
import { WATER } from "../../../src/levels/places/bridge-plan";
import type { Weather } from "../places/bridge-weather";
import { pathOf, type Path } from "./bridge-body";
import { BED } from "./bridge-bed";
import { held, mix, type P3, smooth, soft, track } from "./camera";

/** Where everything of the river is at a second of the scene. Cameras, meshes, strokes and he himself all ask here, so that they agree. */

export const HIM = meeting.hero;
export const [SIN, COS] = [Math.sin(HIM.heading), Math.cos(HIM.heading)];
/** A place told from him: metres towards the Leviathan, to his right, and up from the planks. */
export const near = (ahead: number, right: number, up: number): P3 => [HIM.x + SIN * ahead - COS * right, HIM.y + up, HIM.z + COS * ahead + SIN * right];

// ---------- Weather ----------

/** The one beside him: all other lamps go out before it, and it takes a roar to put this one out. */
export const HIS: P3 = [91.6, 3.66, 123.7];
/** When each lamp goes out, the farthest first, and when it comes on again. */
export function lampAt(x: number, z: number): { out: number; on: number } {
  const north = z < 116 ? 0 : 0.12;
  const [far, second, low, near_] = R.out;
  if (x < 60) return { out: far + north, on: 15.6 - north };
  if (x < 75) return { out: second + north, on: 15.44 - north };
  if (x < 88) return { out: low + north, on: 15.24 - north };
  return north ? { out: R.roars + 0.1, on: 15 } : { out: near_, on: 15.1 };
}
/** It flares once, gutters, and is gone; coming back it catches at the second try. */
function burns(t: number, x: number, z: number): number {
  const { out, on } = lampAt(x, z);
  if (t >= on) return t - on < 0.05 ? 1.3 : t - on < 0.11 ? 0.25 : 1;
  if (t >= out) return 0;
  if (x === HIS[0] && z > 116) {
    // As long as the other one looks at him, it is only a spark.
    if (t > R.ducks && t < R.wakes) return 0;
    if (t > R.ducks - 0.4 && t < R.wakes + 0.3) return Math.sin(t * 71) > 0.1 ? 0.8 : 0.35;
    return t < R.wave ? 1 : 1.05 + 0.12 * Math.sin(t * 31);
  }
  return t < out - 0.18 ? 1 : Math.sin(t * 84) > -0.2 ? 1.5 : 0.4;
}
/** How far the river has drawn back, as a z: everything behind it lies bare. */
const frontAt = (t: number): number => (t < R.ebb ? mix(176, 126, held((t - 2.4) / 0.35)) : mix(116, 58, held((t - R.ebb) / (R.face - R.ebb)) ** 1.35));
const isBare = (t: number): boolean => t > 2.4 && t < R.wave;
const swellAt = (t: number): number => (t >= R.head && t < R.whole ? 0 : t < R.wave ? -0.75 * smooth(0.3, 1.3, t) : track(t, [R.wave, 0.6], [R.strikes + 0.3, 1.1], [R.whole, 0.7], [R.name, 0.45], [R.ends, 0]));
export const weatherAt = (t: number): Weather => ({
  // Its last drops fall slower and slower, and stay where they are.
  falls: 40 + (t < R.hush ? t - t ** 2 / (2 * R.hush) : R.hush / 2) + Math.max(0, t - R.wave) * 1.15,
  hangs: t < R.wave ? smooth(0.3, R.hush, t) : 0,
  ...(t > R.roars && t < R.ends - 0.35 && { wind: [-SIN * 26, 1.5, -COS * 26] }),
  low: isBare(t) ? 3.9 : 0, front: frontAt(t), swell: swellAt(t), coils: soft(R.stands - 0.45, R.ends - 0.05, t), still: t < R.ebb ? 0.85 * smooth(0.3, 1.3, t) : 0,
  burns: (x, z) => burns(t, x, z),
});
/** Far off, behind where its head comes up, there is lightning in the clouds: it leaves the lit water before a lit sky. Much less than the bolt that follows. */
export const glowsAt = (t: number): number => (t < R.head || t > R.flash ? 0 : smooth(R.breaks + 0.02, R.breaks + 0.24, t) * (0.92 + 0.08 * Math.sin(t * 37)) * (1 - smooth(R.whole, R.flash - 0.05, t)));
/** The height of the water at a place, near enough for boats and splashes. */
export const levelAt = (t: number) => (x: number, z: number): number => {
  const edge = z - frontAt(t) + 1.9 * Math.sin(x * 0.19) + 0.8 * Math.sin(x * 0.57 + 1);
  return WATER - 0.1 - (isBare(t) ? 3.9 * smooth(-6, 3, edge) : 0);
};

// ---------- The wall ----------

interface Wave { front: number; high: number; hangs: number; clock: number; gleam: number; swims?: readonly [number, number, number, number] }
export function waveAt(t: number): Wave | null {
  if (t >= R.below + 0.4 && t < R.wave) {
    // Far off the horizon gets up.
    const k = held((t - R.breath) / (R.wave - R.breath));
    return { front: 58 + 5 * k, high: track(t, [R.breath - 0.6, 3], [R.breath + 0.15, 7], [R.wave, 25]), hangs: 0.15 + 0.5 * k, clock: t * 0.5, gleam: 0.5 + 0.5 * k, swims: [102 - 34 * k, smooth(0.05, 0.4, k), 5.5 + 2 * k, 15] };
  }
  if (t >= R.wave && t < R.head) {
    const k = (t - R.wave) / (R.strikes - R.wave);
    // It comes on with its lip over the landing, breaks there, and sinks into itself.
    const falls = smooth(R.strikes, R.strikes + 0.75, t);
    return { front: t < R.strikes ? mix(95, 106.4, k) : 106.4, high: mix(11, 14.5, Math.min(1, k)) * (1 - falls) ** 1.5, hangs: 0.5 + 0.5 * Math.min(1, k), clock: t, gleam: 1 };
  }
  // Behind the head, as it comes through.
  if (t >= R.head && t < R.whole) return { front: 98.5, high: track(t, [R.head, 11], [R.breaks + 0.3, 10.5], [R.whole, 5]), hangs: 0.55, clock: t, gleam: 1.25 };
  return null;
}

// ---------- Its body ----------

const TAU = Math.PI * 2;
/** Under the landing and out again, over and over, and at last northwards past its edge, before his feet: how it comes through the mud. */
const REST: P3 = [96, BED + 0.1, 118];
const LAIR: Path = pathOf(420, (k) => {
  const winds = (q: number): P3 => {
    const a = q * TAU * 4.1 + 0.9;
    return [44 + q * 46, BED - 0.25 + 0.4 * Math.sin(a * 2 + 1), 113.5 + 12.4 * Math.sin(a) + 1.2 * Math.sin(a * 2.3)];
  };
  const u = Math.max(0, (k - 0.82) / 0.18);
  if (u === 0) return { p: winds(k / 0.82), back: [0.1 * Math.sin(k * 40), 1, 0.1 * Math.cos(k * 33)] };
  const [from, before] = [winds(1), winds(0.99)];
  const [h0, h1, h2, h3] = [2 * u ** 3 - 3 * u ** 2 + 1, u ** 3 - 2 * u ** 2 + u, 3 * u ** 2 - 2 * u ** 3, u ** 3 - u ** 2];
  const ends = [0, 0, -34];
  return { p: ([0, 1, 2] as const).map((n) => h0 * from[n] + h1 * (from[n] - before[n]) * 16 + h2 * REST[n] + h3 * ends[n]!) as P3, back: [0, 1, 0] };
});
/** Over the landing three times from the south, and under it back again. */
const COILS = [71.8, 77.5, 83.2] as const;
const TURNS = 2.8;
const RIBS: Path = pathOf(640, (k) => {
  const a = -0.55 + k * TURNS * TAU;
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const x = COILS[0] + ((a - Math.PI / 2) / TAU) * (COILS[1] - COILS[0]);
  return { p: [x, -3 + (s > 0 ? 10.4 : 4.5) * s, 116 - 11.6 * c], back: [0, s, -c] };
});
/** Where on the way it is highest over the landing, each time. */
const TOPS = COILS.map((_, i) => ((0.55 + Math.PI / 2 + i * TAU) / (TURNS * TAU)) * RIBS.long);

interface Lies { path: Path; far: number; size: number; nose: number; low: number; fins: number }
/** How far the thing in the mud still has to go: it comes past him, slower and slower, and lies still. */
const comesAt = (t: number): number => (t < R.below ? 24 - 0.7 * (t - R.ebb) : 15.5 * (1 - smooth(R.below - 0.5, R.opens - 0.06, t)) ** 1.35);
export function bodyAt(t: number): Lies | null {
  // As long as nobody looks it might be the ground. Then it moves.
  if (t >= R.ebb && t < R.breath) return { path: LAIR, far: LAIR.long - comesAt(t) - 3.4, size: 1.75, nose: 0, low: t < R.below ? 1.7 : 0.25, fins: 0.15 + 0.75 * smooth(R.below, R.opens, t) };
  if (t < R.wave) return null;
  const [one, two, three] = R.coils;
  const end = RIBS.long;
  const far = t < one ? mix(-46, TOPS[0]!, (t - R.wave) / (one - R.wave)) : t < two ? mix(TOPS[0]!, TOPS[1]!, (t - one) / (two - one)) : t < three ? mix(TOPS[1]!, TOPS[2]!, (t - two) / (three - two))
    : mix(TOPS[2]!, end, soft(three, three + 0.5, t)) + Math.max(0, t - three) * 1.6;
  return { path: RIBS, far, size: 1.75, nose: 7, low: 13 * smooth(R.name + 0.1, R.stands - 0.1, t), fins: 1.3 };
}
/** Its foremost end, for the spray it throws. */
export const noseAt = (t: number): P3 | null => {
  const lies = bodyAt(t);
  return lies && t >= R.wave ? lies.path.at(lies.far).p : null;
};

/** Its neck and head as they are drawn before the fight: it comes near, and for as long as nobody has a measure for it it is bigger than it will be. */
interface Neck { x: number; y: number; z: number; heading: number; size: number; t: number }
export function neckAt(t: number): Neck | null {
  if (t < R.head || t >= R.stands) return null;
  // Its head leads: `high` is where that is, and the neck follows below the water.
  const led = (ahead: number, high: number, turned: number, size: number, at: number): Neck => {
    const [, up] = stanceAt("arrive", at, 1).knots[6];
    const [x, , z] = near(ahead, 0, 0);
    return { x, y: high - up * size, z, heading: HIM.heading + Math.PI + turned, size, t: at };
  };
  // It is there from the first picture on, horns first; then up, over the top, and back: a tower does not stop at once.
  if (t < R.whole) return led(11.2, track(t, [R.head - 0.1, -0.95], [R.breaks, 0.1], [R.whole + 0.1, 8.8]), -0.75, 2.6, 2.3);
  if (t < R.eyes) return led(12.4, track(t, [R.whole - 0.3, 7.6], [R.whole + 0.3, 10.6], [R.eyes - 0.2, 9.9]), mix(-1.05, -0.62, smooth(R.dims - 0.55, R.eyes, t)), 2.6, arrivesAt(t));
  const at = arrivesAt(t);
  const [, up, ahead] = stanceAt("arrive", at, 1).knots[6];
  // It comes down to him, draws back to take breath, and roars; then it is it that gives way.
  const [size, k] = [1.6, smooth(R.yields, R.stands - 0.03, t)];
  const [x, , z] = near(track(t, [R.eyes, 5.6], [R.gasps, 4.3], [R.roars - 0.04, 5.3], [R.roars + 0.14, 4], [R.yields, 4.5]) + ahead * size, 0, 0);
  const y = track(t, [R.eyes - 0.1, 2.5], [R.gasps, 1.25], [R.roars - 0.04, 1.9], [R.roars + 0.14, 1.3]) - up * size;
  return { x: mix(x, 95.2, k), y: mix(y, -1, k), z: mix(z, 110.5, k), heading: HIM.heading + Math.PI, size: mix(size, 1, k), t: at };
}
/** The bag under its chin is slack until it draws breath: then it fills, and what burns in it shows. */
export const bagAt = (t: number): number => (t < R.eyes ? 0.34 : track(t, [R.gasps, 0.34], [R.roars, 0.62], [R.yields, 0.62], [R.stands - 0.1, 1]));
/** What its face does besides: how far it is held straight at him, how far the snout hangs, and how far the jaws are open (1 as they are made). */
export function faceAt(t: number): { straight: number; nod: number; jaw: number | null } {
  if (t < R.whole) return { straight: 0, nod: track(t, [R.head, 0.62], [R.breaks + 0.35, -0.12], [R.whole, 0]), jaw: null };
  const bends = t >= R.eyes ? 1 - smooth(R.gasps + 0.05, R.roars - 0.08, t) : 0;
  return { straight: bends, nod: -0.1 * bends, jaw: bends > 0 ? mix(0.35, 0.95, smooth(R.eyes, R.gasps, t)) : null };
}
/** A place on its head, told in the head's own metres. */
export function onHead(t: number, place: readonly [number, number, number]): P3 {
  const neck = neckAt(t) ?? { x: 95.2, y: -1, z: 110.5, heading: HIM.heading + Math.PI, size: 1, t: arrivesAt(t) };
  const { knots, head } = stanceAt("arrive", neck.t, 1);
  const [x, y, z] = byHead(head, place).map((v, i) => (v + knots[6][i]!) * neck.size) as P3;
  const [s, c] = [Math.sin(neck.heading), Math.cos(neck.heading)];
  return [neck.x + x * c + z * s, neck.y + y, neck.z + z * c - x * s];
}
/** It draws breath once before it opens its eye, 0..1: until then it was a stone. */
export const breathesAt = (t: number): number => smooth(5.85, 6.1, t) * (1 - smooth(6.16, 6.46, t));
/** Where its eye is, which way that lies, and how far it still slides. */
export const eyeAt = (t: number): P3 => LAIR.at(LAIR.long - comesAt(t)).p;
/** Lightning: at once as bright as day, then it stands and trembles for as long as it takes to see all of it. */
export function flashAt(t: number): number {
  const since = t - R.flash;
  if (since < 0) return 0;
  const stands = 0.8 + 0.12 * Math.sin(since * 47) + 0.08 * Math.sin(since * 83 + 1);
  return Math.max(Math.exp(-since * 9), stands * (1 - smooth(R.dims, R.eyes + 0.1, t)));
}
