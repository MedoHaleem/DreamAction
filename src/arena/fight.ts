/**
 * The rules of the arena: where everybody is, who shoots and who gets hurt. No page and no picture, in fixed steps,
 * so that a fight can be tested and, later, turned back. The centre of the floor is 0, 0 and its top is y = 0.
 * Headings and the yaw run from +z towards +x, as in the town; a positive pitch looks down.
 */

import { type Attack, type Boss, BOSS, createBoss, dragged, isAloft, moveMarionette, moveStrings } from "./marionette";
import { doingOf, type Row, shapeAt, shapeGliding } from "./shape";
import { type Cast, cast, type Collapse, type Hug, moveSpells, paceOf, slowOf, type Spell, SPELLS } from "./spells";
import { SWITCH, WEAPON_NAMES, WEAPONS, type Weapon, type WeaponName } from "./weapons";
import { createWave, FIRST_HOUR, MIDNIGHT, type Run, RUN, WAVES } from "./waves";

export type { Boss } from "./marionette";
export type V3 = readonly [number, number, number];

export const STEP = 1 / 60;

/** Chance that is the same again for the same seed. Its state is a number of the fight, so that a copy goes on the same way. */
function chance(f: Fight): number {
  f.luck = (f.luck + 0x6d2b79f5) >>> 0;
  let t = Math.imul(f.luck ^ (f.luck >>> 15), f.luck | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** How long a dodge moves him, and how fast at each moment of it: off at once, and nearly still when his feet are down. */
export const DODGE_ENDS = 0.36;
export function dodgeSpeed(t: number): number {
  const k = Math.max(0, Math.min(1, (t - DODGE_ENDS / 2) / (DODGE_ENDS / 2)));
  return 9.45 + (0.6 - 9.45) * k * k * (3 - 2 * k);
}

/** Max Payne shootdodge timings (seconds), arc (metres), speed (m/s), and bullet-time scale. */
export const DIVE = {
  launch: 0.1,
  air: 0.46,
  slide: 0.74,
  prone: 0.9,
  total: 1.5,
  safe: 0.52,
  wait: 0.9,
  speed: 8.8,
  height: 0.42,
  pace: 0.4,
} as const;

/** Shootdodge bullet-time bar tuning: 2 consecutive slow-mo dives empty the bar; refills slowly over time and on kills. */
export const DIVE_BAR = {
  max: 1,
  cost: 0.5,
  refillPerSec: 0.045,
  killGain: 0.22,
  heavyKillGain: 0.38,
} as const;

export type DivePhase = "launch" | "air" | "slide" | "prone" | "recover";
export type DiveStep = "forward" | "back" | "left" | "right";

const smooth01 = (a: number, b: number, v: number): number => {
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** Current shootdodge phase at `t` seconds into the dive. */
export function divePhase(t: number): DivePhase {
  if (t < DIVE.launch) return "launch";
  if (t < DIVE.air) return "air";
  if (t < DIVE.slide) return "slide";
  if (t < DIVE.prone) return "prone";
  return "recover";
}

/** Vertical arc offset (metres above floor) at `t` seconds into the dive: parabolic arc in `launch..air`, 0 on `slide..recover`. */
export function diveHeight(t: number): number {
  const takeOff = DIVE.launch * 0.5;
  if (t <= takeOff || t >= DIVE.air) return 0;
  const k = (t - takeOff) / (DIVE.air - takeOff);
  return DIVE.height * 4 * k * (1 - k);
}

/** Horizontal dive speed (m/s) at `t` seconds: launch burst -> airborne glide -> smooth ground slide to 0 by `DIVE.slide`. */
export function diveSpeed(t: number): number {
  if (t < 0 || t >= DIVE.slide) return 0;
  if (t < DIVE.launch) return DIVE.speed * (0.55 + 0.45 * smooth01(0, DIVE.launch, t));
  if (t < DIVE.air) return DIVE.speed * (1 - 0.3 * ((t - DIVE.launch) / (DIVE.air - DIVE.launch)));
  const k = (t - DIVE.air) / (DIVE.slide - DIVE.air);
  return DIVE.speed * 0.7 * (1 - k) * (1 - k);
}

/** 0..1 body posture height factor for lowering camera & muzzle (1 = standing, ~0.1 = prone on floor). */
export function divePostureHeight(diving: DiveState | null | undefined): number {
  if (!diving) return 1;
  const { t } = diving;
  if (t < DIVE.launch) return 1 - 0.28 * smooth01(0, DIVE.launch, t);
  if (t < DIVE.air) return 0.72 - 0.42 * smooth01(DIVE.launch, DIVE.air, t);
  if (t < DIVE.slide) return 0.3 - 0.2 * smooth01(DIVE.air, DIVE.slide, t);
  if (t < DIVE.prone) return 0.1;
  const uRec = Math.max(0, Math.min(1, (t - DIVE.prone) / (DIVE.total - DIVE.prone)));
  return 0.1 + 0.22 * smooth01(0, 0.36, uRec) + 0.68 * smooth01(0.3, 0.94, uRec);
}

/** Bullet-time time-scale for a dive: `DIVE.pace` (0.40) through `launch`/`air`/`slide` when `slowMo` is active, easing smoothly back to 1 during `prone`/`recover`; returns `1` for non-slow-mo dives. */
export function divePaceOf(diving: DiveState | null | undefined): number {
  if (!diving || !diving.slowMo) return 1;
  const { t } = diving;
  if (t >= DIVE.total) return 1;
  const enter = smooth01(0, 0.06, t);
  const leave = 1 - smooth01(DIVE.slide, DIVE.total - 0.12, t);
  return 1 - (1 - DIVE.pace) * Math.min(enter, leave);
}

/** Adds bullet-time dive bar charge, clamped to `0..DIVE_BAR.max`. */
export function addDiveBar(hero: Pick<Hero, "diveBar">, amount: number): void {
  hero.diveBar = Math.max(0, Math.min(DIVE_BAR.max, hero.diveBar + amount));
}

/** Progressively drains `DIVE_BAR.cost` across `0..DIVE.slide` of a slow-mo dive, or passively refills when not diving and off cooldown. */
export function stepDiveBar(hero: Pick<Hero, "diveBar" | "diving" | "dodgeWait">): void {
  const { diving } = hero;
  if (diving) {
    if (!diving.slowMo) return;
    const progress = Math.min(1, diving.t / DIVE.slide);
    const targetDrain = DIVE_BAR.cost * progress;
    const prevDrained = diving.drained ?? 0;
    const delta = targetDrain - prevDrained;
    if (delta > 0) {
      diving.drained = targetDrain;
      const next = hero.diveBar - delta;
      hero.diveBar = Math.max(0, progress >= 1 ? Math.round(next * 1e12) / 1e12 : next);
    }
    return;
  }
  if (hero.dodgeWait === 0 && hero.diveBar < DIVE_BAR.max) {
    hero.diveBar = Math.min(DIVE_BAR.max, hero.diveBar + DIVE_BAR.refillPerSec * STEP);
  }
}

/** World-space unit dive direction and relative step class; neutral input dives forward along `yaw`. */
export function diveDirection(ahead: number, right: number, yaw: number): { dx: number; dz: number; step: DiveStep } {
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const mag = Math.hypot(ahead, right);
  if (mag < 0.15) return { dx: sin, dz: cos, step: "forward" };
  const [forth, side] = [ahead / mag, right / mag];
  const step: DiveStep = Math.abs(side) > Math.abs(forth) ? (side > 0 ? "right" : "left") : forth >= 0 ? "forward" : "back";
  return { dx: sin * forth - cos * side, dz: cos * forth + sin * side, step };
}

/** Everything there is to tune, in metres, seconds and points. */
export const TUNE = {
  floor: 14,
  hero: { radius: 0.32, health: 100, run: 4.8, sprint: 6.8, aimed: 2.6, quick: 0.05, sprintQuick: 0.09, safe: 0.6 },
  dodge: { lasts: DIVE.total, safe: DIVE.safe, wait: DIVE.wait },
  gun: { ...WEAPONS.lamplighter, range: 60, muzzleReach: 7 },
  block: {
    radius: 0.42, weakRadius: 0.25, health: 40, speed: 3.1,
    rise: 1, near: 2.3, ring: 4.4, windup: 0.6, lunge: 0.26, lungeSpeed: 9.5, reach: 0.95, damage: 12, rest: 0.8, flinch: 0.16, stagger: 0.7, kick: 3.2,
  },
  /** How many may attack at the same time; the others circle. */
  attackers: 2,
  /** Blocks in the arena at first and at most, and how many have to fall for one more. */
  crowd: { first: 3, most: 7, each: 5, pause: 0.7, clear: 6 },
} as const;

export type Kind = "block" | "intruder" | "teeth" | "phone" | "pursuer" | "marionette";

/** What one kind can take and do. Lengths in metres, times in seconds. */
export interface KindTune {
  radius: number;
  /** The weak spot's size, and the side it can be hit from: 1 the front, -1 the back, 0 any. Where it is depends on what the creature does. */
  weakRadius: number;
  faces: 1 | -1 | 0;
  health: number;
  speed: number;
  rise: number;
  /** From how near it attacks, and how far it keeps while it waits. */
  near: number;
  ring: number;
  windup: number;
  lunge: number;
  lungeSpeed: number;
  reach: number;
  damage: number;
  rest: number;
  flinch: number;
  stagger: number;
  kick: number;
  /** A leap ends this far from him, middle to middle, so that nobody ends up inside him. */
  stops: number;
}
const { block: plain } = TUNE;
export const KINDS: Readonly<Record<Kind, KindTune>> = {
  block: { ...plain, faces: 0, stops: 0 },
  intruder: { ...plain, radius: 0.32, weakRadius: 0.22, faces: 1, reach: 1.35, stops: 1.25 },
  // One shot each: they come in packs, and leap from further away than they look.
  teeth: {
    ...plain, radius: 0.36, weakRadius: 0.2, faces: 1, health: 10, speed: 3.8, rise: 0.7,
    near: 3, ring: 4, windup: 0.4, lunge: 0.35, lungeSpeed: 9.5, reach: 0.8, damage: 6, stops: 0,
  },
  // Keeps away and sends rings of sound.
  phone: {
    ...plain, radius: 0.34, weakRadius: 0.24, faces: 1, health: 30, speed: 2,
    near: 11, ring: 7, windup: 0.9, lunge: 0.35, lungeSpeed: 0, damage: 10, rest: 2, flinch: 0.2, stagger: 1.2, stops: 0,
  },
  pursuer: {
    ...plain, radius: 0.55, weakRadius: 0.32, faces: -1, health: 200, speed: 2.2, rise: 1.6,
    near: 8.5, ring: 5, windup: 1, lunge: 1.2, lungeSpeed: 8.5, reach: 1.15, damage: 25, rest: 0.9, flinch: 0.2, stagger: 0.9, kick: 0.6, stops: 0,
  },
  // The boss; what it does is in `marionette.ts`.
  marionette: { ...plain, radius: 0.6, weakRadius: 0.34, faces: 0, health: 1800, speed: 2.4, rise: 3, windup: 0.9, kick: 0, stops: 0 },
};
/** The Pursuer's other rules: iron in front, a slam when he is close, and a long kneel after a charge that missed. */
export const PURSUER = { front: 0.4, close: 3, raise: 0.8, slam: 0.35, hurts: [0.12, 0.2], slamReach: 2.6, slamAhead: 1.3, kneel: 2.5 } as const;
export const RING = { speed: 9, up: 1.35, radius: 0.55, lasts: 3 } as const;

/** Stone posts to hide behind. */
export interface Post {
  x: number;
  z: number;
  r: number;
  h: number;
}
export const POSTS: readonly Post[] = [0.5, 1.6, 2.7, 3.6, 4.9].map((turn, i) => {
  const out = i % 2 ? 9 : 6.4;
  return { x: Math.sin(turn * 1.2566) * out, z: Math.cos(turn * 1.2566) * out, r: 0.55, h: i % 2 ? 3.2 : 1.15 };
});

/** Active Max Payne shootdodge state. */
export interface DiveState {
  /** Seconds since the dive began (`0..DIVE.total`). */
  t: number;
  /** Unit horizontal dive direction. */
  dx: number;
  dz: number;
  /** Initial body orientation class relative to `launchYaw`. */
  step: DiveStep;
  /** Hero yaw when the dive launched. */
  launchYaw: number;
  /** Vertical arc offset above the ground in metres. */
  y: number;
  /** Current phase of the dive. */
  phase: DivePhase;
  /** Whether this dive engaged bullet-time slow motion (`diveBar >= DIVE_BAR.cost` at launch). */
  slowMo?: boolean;
  /** Portion of `DIVE_BAR.cost` drained so far during this slow-mo dive. */
  drained?: number;
}

export interface Orders {
  /** Relative to the way he looks, each -1..1. */
  ahead: number;
  right: number;
  yaw: number;
  pitch: number;
  /** Where the camera stands: shots go to whatever lies under the crosshair. */
  eye: V3;
  aim: boolean;
  fire: boolean;
  dodge: boolean;
  reload: boolean;
  /** Hold Shift to sprint forward. */
  sprint?: boolean;
  /** Hook for a diving jump (shootdodge). */
  dive?: boolean;
  /** A card he plays. */
  cast?: Spell | null;
  /** A weapon he takes in hand. */
  weapon?: WeaponName | null;
}

export type Mood = "rise" | "chase" | "windup" | "lunge" | "rest" | "flinch" | "stagger" | "held";

export interface Block {
  id: number;
  x: number;
  z: number;
  /** Where it was a step ago, to draw what lies between two steps. */
  was: { x: number; z: number };
  heading: number;
  health: number;
  mood: Mood;
  /** Seconds in this mood. */
  t: number;
  /** Speed of a push that is still wearing off. */
  kx: number;
  kz: number;
  /** Which way round it circles while others attack. */
  side: 1 | -1;
  struck: boolean;
  kind: Kind;
  /** The Pursuer slams instead of charging. */
  slams: boolean;
  /** Seconds this rest lasts. */
  rests: number;
  /** Metres it has come, along the way it faces: its feet follow this. */
  way: number;
  /** Its own speed over the ground, to the front and to its left, in metres a second of its own time. */
  pace: { ahead: number; left: number };
  /** The Marionette's attack, and the seconds it is in it. */
  attack?: Attack | null;
  at?: number;
}

/** A ring of sound on its way. */
export interface Ring {
  x: number;
  z: number;
  was: { x: number; z: number };
  heading: number;
  t: number;
}

export interface Hero {
  x: number;
  z: number;
  was: { x: number; z: number };
  vx: number;
  vz: number;
  yaw: number;
  pitch: number;
  aiming: boolean;
  /** Whether he is actively sprinting in this step. */
  sprinting: boolean;
  /** Active Max Payne shootdodge state, or null. */
  diving: DiveState | null;
  /** Bullet-time dive bar (`0..1`): each slow-mo dive costs `0.5`; refills slowly over time and on kills. */
  diveBar: number;
  health: number;
  weapon: WeaponName;
  /** Shots in the one he holds, and in each as he last put it away. */
  shots: number;
  rounds: Record<WeaponName, number>;
  /** Seconds until he has the other weapon up. */
  drawing: number;
  /** Seconds until the next shot. */
  cool: number;
  /** Seconds of reloading left, 0 when he is not. */
  reloading: number;
  /** Seconds since the dodge began, or null. */
  dodging: number | null;
  dodgeWait: number;
  /** Where this dodge, or the last one, goes: always one of two steps, so that he never turns his back. */
  step: "back" | "left" | "right";
  dx: number;
  dz: number;
  /** Seconds in which nothing hurts him after a blow. */
  safe: number;
  /** Stars to pay cards with. */
  lucidity: number;
  /** The card he is playing right now, with his hand up. */
  casting: { spell: Spell; t: number } | null;
  /** Seconds for which a noose still drags him, and for which he can play no card. */
  tangled: number;
  bound: number;
}

/** Where one grain of light ended. */
export interface Mark {
  to: V3;
  hit: "block" | "weak" | "stone" | "air";
  id: number | null;
}

/** One ricochet reflection segment from a bouncing weapon. */
export interface Bounce {
  from: V3;
  to: V3;
  hit: Mark["hit"];
  id: number;
}

export type Event =
  | ({ kind: "shot"; weapon: WeaponName; from: V3; /** Where the other grains went, or whom else it went through. */ more: Mark[]; bounces?: Bounce[] } & Mark)
  | { kind: "splash"; x: number; y: number; z: number; radius: number }
  | { kind: "switch"; weapon: WeaponName }
  | { kind: "empty" | "reload" | "loaded" | "dodge" | "over" }
  | { kind: "dive"; step: DiveStep; x: number; z: number; slowMo: boolean }
  | { kind: "diveLand"; x: number; z: number; slowMo: boolean }
  | { kind: "fall"; x: number; z: number; heading: number; weak: boolean; who: Kind; id: number; way: number; by: "shot" | "angel" | "embrace" | "stand" | "collapse" }
  | { kind: "windup" | "rise" | "lunge"; x: number; z: number; heading: number; who: Kind; id: number; slams: boolean }
  | { kind: "cast"; spell: Spell; x: number; z: number }
  | { kind: "fizzle"; spell: Spell; why: "lucidity" | "target" | "busy" | "bound" }
  | { kind: "land" | "closed" | "collapse-burst"; x: number; z: number }
  | { kind: "sight-ends" | "blanket-ends" }
  /** The Marionette: an attack as it begins, and again with `blow` as it strikes; and what else befalls it. */
  | { kind: "boss"; what: Attack | "up" | "lane" | "snared" | "free" | "tangled" | "slump" | "snap" | "embraced"; blow: boolean; x: number; z: number }
  | { kind: "won" }
  /** The run: a wave begins, one is over and the clock strikes the hour, midnight begins, it strikes for the nth time, he is set in his place, and the scene is over. */
  | { kind: "wave"; wave: number }
  | { kind: "hour"; hour: number }
  | { kind: "strike"; nth: number }
  | { kind: "midnight" | "staged" | "boss-fight" }
  | { kind: "hurt"; x: number; z: number };

export interface Fight {
  hero: Hero;
  /** Grey blocks only, or the nightmares. */
  dream: boolean;
  rings: Ring[];
  blocks: Block[];
  time: number;
  felled: number;
  fired: number;
  landed: number;
  nextRise: number;
  over: boolean;
  /** What happened since somebody last emptied the list. */
  events: Event[];
  luck: number;
  ids: number;
  /** The cards at work, each at most once. */
  sight: Cast | null;
  embrace: Hug | null;
  angel: Cast | null;
  stand: Cast | null;
  blanket: Cast | null;
  collapse: Collapse | null;
  /** The boss, once it is there; and seconds since it fell. */
  boss: Boss | null;
  won: number | null;
  /** The waves that lead to midnight; null where they do not come in waves. */
  run: Run | null;
}

export function createFight(seed = 1, dream = false): Fight {
  return {
    dream, rings: [],
    hero: {
      x: 0, z: 0, was: { x: 0, z: 0 }, vx: 0, vz: 0, yaw: 0, pitch: 0, aiming: false, sprinting: false, diving: null, diveBar: DIVE_BAR.max, health: TUNE.hero.health,
      weapon: "lamplighter", shots: WEAPONS.lamplighter.shots,
      rounds: Object.fromEntries(WEAPON_NAMES.map((name) => [name, WEAPONS[name].shots])) as Record<WeaponName, number>,
      drawing: 0, cool: 0, reloading: 0, dodging: null, dodgeWait: 0, step: "back", dx: 0, dz: 0, safe: 0, lucidity: SPELLS.stars, casting: null, tangled: 0, bound: 0,
    },
    blocks: [], time: 0, felled: 0, fired: 0, landed: 0, nextRise: 1, over: false, events: [], luck: seed >>> 0, ids: 0,
    sight: null, embrace: null, angel: null, stand: null, blanket: null, collapse: null, boss: null, won: null, run: null,
  };
}

/** A fight against the Marionette alone. */
export function createBossFight(seed = 1): Fight {
  const f = createFight(seed, true);
  summon(f, { x: 0, z: 8 });
  return f;
}
/** The run from one of its waves on; `at` begins that many seconds into it, for who has seen midnight before. */
export function createRun(seed = 1, wave = 0, at = 0): Fight {
  const f = createFight(seed, true);
  f.run = createWave(wave);
  f.events.push(wave < WAVES.length ? { kind: "wave", wave } : { kind: "midnight" });
  if (at > 0 && f.run.phase === "midnight") {
    stage(f);
    f.run.t = at;
  }
  return f;
}
function summon(f: Fight, at: { x: number; z: number }): void {
  f.blocks.push({
    kind: "marionette", id: f.ids++, x: at.x, z: at.z, was: { x: at.x, z: at.z }, heading: Math.PI, health: KINDS.marionette.health, mood: "rise", t: 0, kx: 0, kz: 0,
    side: 1, struck: false, slams: false, rests: 0, way: 0, pace: { ahead: 0, left: 0 }, attack: null, at: 0,
  });
  f.boss = createBoss(f.blocks.at(-1)!.id);
  f.events.push({ kind: "rise", x: at.x, z: at.z, heading: Math.PI, who: "marionette", id: f.boss.id, slams: false });
}

export const lookOf = (yaw: number, pitch: number): V3 => [Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
export const turnTo = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));
export const near = (from: number, to: number, half: number, dt: number = STEP): number => to + (from - to) * 2 ** (-dt / half);

/** Where a shot leaves the revolver. */
export function muzzleOf({ x, z, yaw, pitch, diving }: Hero): V3 {
  const [fx, fy, fz] = lookOf(yaw, pitch);
  const up = 0.48 + 1.02 * divePostureHeight(diving) + (diving?.y ?? 0);
  return [x + fx * 0.85 - Math.cos(yaw) * 0.12, up + fy * 0.85, z + fz * 0.85 + Math.sin(yaw) * 0.12];
}

/** Metres along a ray to an upright drum, or infinity; 0 from `within` it. */
export function toDrum(o: V3, d: V3, x: number, z: number, r: number, low: number, high: number, within = true): number {
  const [ox, oz] = [o[0] - x, o[2] - z];
  const a = d[0] * d[0] + d[2] * d[2];
  const b = ox * d[0] + oz * d[2];
  const c = ox * ox + oz * oz - r * r;
  if (within && c < 0 && o[1] >= low && o[1] <= high) return 0;
  let best = Infinity;
  const root = b * b - a * c;
  if (a > 1e-9 && root >= 0) {
    const t = (-b - Math.sqrt(root)) / a;
    const y = o[1] + d[1] * t;
    if (t >= 0 && y >= low && y <= high) best = t;
  }
  if (Math.abs(d[1]) > 1e-9) {
    const t = (high - o[1]) / d[1];
    if (t >= 0 && t < best && Math.hypot(ox + d[0] * t, oz + d[2] * t) <= r) best = t;
  }
  return best;
}

function toBall(o: V3, d: V3, x: number, y: number, z: number, r: number): number {
  const [ox, oy, oz] = [o[0] - x, o[1] - y, o[2] - z];
  const b = ox * d[0] + oy * d[1] + oz * d[2];
  if (ox * ox + oy * oy + oz * oz < r * r) return 0;
  const root = b * b - (ox * ox + oy * oy + oz * oz - r * r);
  if (root < 0) return Infinity;
  const t = -b - Math.sqrt(root);
  return t >= 0 ? t : Infinity;
}

/** Where its body and weak spot are right now, as its model is drawn. */
export function shapeOf(block: Block): Row {
  const { kind, pace } = block;
  const doing = doingOf(block, isMoving(block));
  return doing.act === "glide" ? shapeGliding(kind, pace.ahead / KINDS[kind].speed) : shapeAt(kind, doing);
}
export const isMoving = ({ pace }: Block): boolean => Math.hypot(pace.ahead, pace.left) > 0.25;

interface Hit {
  far: number;
  block: Block | null;
  weak: boolean;
  stone: boolean;
}

/** The first thing on a ray. `wider` makes the blocks, and nothing else, that much thicker. From the `barrel` a post counts even from inside it. */
function trace(blocks: readonly Block[], from: V3, way: V3, range: number, wider = 0, barrel = false): Hit {
  const hit: Hit = { far: range, block: null, weak: false, stone: false };
  for (const { x, z, r, h } of POSTS) {
    const far = toDrum(from, way, x, z, r, 0, h, barrel);
    if (far < hit.far) Object.assign(hit, { far, stone: true });
  }
  if (way[1] < 0) {
    const far = -from[1] / way[1];
    if (far < hit.far && Math.hypot(from[0] + way[0] * far, from[2] + way[2] * far) < TUNE.floor) Object.assign(hit, { far, stone: true });
  }
  for (const block of blocks) {
    if (block.mood === "rise" || isAloft(block)) continue;
    const { radius, weakRadius, faces } = KINDS[block.kind];
    const [weakUp, weakOut, low, high, ...thirds] = shapeOf(block);
    const [sin, cos] = [Math.sin(block.heading), Math.cos(block.heading)];
    const tall = (high - low) / 3;
    // Three drums, one on the other, because hardly any of them stands upright when it matters.
    const body = Math.min(...thirds.map((out, i) => toDrum(from, way, block.x + sin * out, block.z + cos * out, radius + wider, low + tall * i, low + tall * (i + 1) + (i === 2 ? wider : 0))));
    const open = faces === 0 || (way[0] * sin + way[2] * cos) * faces < 0.1;
    const weak = open ? toBall(from, way, block.x + sin * weakOut, weakUp, block.z + cos * weakOut, weakRadius + wider) : Infinity;
    const far = Math.min(body, weak);
    if (far < hit.far) Object.assign(hit, { far, block, weak: weak < Infinity, stone: false });
  }
  return hit;
}

/** What one blow does to one of them. */
interface Blow {
  points: number;
  weak: boolean;
}

function shoot(f: Fight, eye: V3): void {
  const { hero } = f;
  const own = WEAPONS[hero.weapon];
  const middle = lookOf(hero.yaw, hero.pitch);
  const from = muzzleOf(hero);
  // Whatever stands between the camera and his back is not in his way.
  const shoulderY = 0.48 + 0.92 * divePostureHeight(hero.diving) + (hero.diving?.y ?? 0);
  const skip = Math.max(0, (hero.x - eye[0]) * middle[0] + (shoulderY - eye[1]) * middle[1] + (hero.z - eye[2]) * middle[2]) + 0.35;
  const start: V3 = [eye[0] + middle[0] * skip, eye[1] + middle[1] * skip, eye[2] + middle[2] * skip];
  const blows = new Map<Block, Blow>();
  const marks: Mark[] = [];
  const hits: { to: V3; hit: Hit }[] = [];
  const turn = own.grains > 1 || own.spread > 0 ? chance(f) * Math.PI * 2 : 0;
  for (let i = 0; i < own.grains; i++) {
    // One in the middle and the others around it for multi-grain scatter; single-grain spread jitters within the cone.
    const singleSpread = own.grains === 1 && own.spread > 0;
    const round = singleSpread ? turn : turn + (i / (own.grains - 1 || 1)) * Math.PI * 2;
    const out = singleSpread ? own.spread * chance(f) : i === 0 ? 0 : own.spread * (0.45 + 0.55 * chance(f));
    const way = out === 0 ? middle : lookOf(hero.yaw + Math.cos(round) * out, hero.pitch + Math.sin(round) * out);
    for (const { to, hit, far } of flight(f.blocks, start, from, way, own)) {
      marks.push({ to, hit: hit.block ? (hit.weak ? "weak" : "block") : hit.stone ? "stone" : "air", id: hit.block?.id ?? null });
      hits.push({ to, hit });
      if (!hit.block) continue;
      const { block, weak } = hit;
      const left = own.fades ? 1 - 0.75 * Math.max(0, Math.min(1, (far - own.fades[0]) / (own.fades[1] - own.fades[0]))) : 1;
      const front = middle[0] * Math.sin(block.heading) + middle[2] * Math.cos(block.heading) < -0.2;
      const iron = block.kind === "pursuer" && !weak && front && !own.pierces ? PURSUER.front : block.kind === "marionette" && own.grains > 1 ? BOSS.grains : 1;
      const blow = blows.get(block) ?? { points: 0, weak: false };
      blows.set(block, { points: blow.points + own.damage * left * (weak ? own.weak * (iron === BOSS.grains ? iron : 1) : iron), weak: blow.weak || weak });
    }
  }
  const bounceList: Bounce[] = [];
  const bounceHits: { block: Block; points: number; way: V3 }[] = [];
  if (own.bounces) {
    const primary = hits.find(({ hit }) => hit.block !== null);
    if (primary?.hit.block) {
      const seen = new Set<Block>(blows.keys());
      let curBlock = primary.hit.block;
      let curFrom = primary.to;
      let prevPoints = blows.get(curBlock)!.points;
      for (let b = 0; b < own.bounces; b++) {
        let nearest: Block | null = null;
        let least = 6.5;
        for (const cand of f.blocks) {
          if (seen.has(cand) || cand.mood === "rise" || cand.mood === "held" || isAloft(cand)) continue;
          const far = Math.hypot(cand.x - curBlock.x, cand.z - curBlock.z);
          if (far > 6.5 || (nearest !== null && far >= least) || !inSight(curBlock, cand)) continue;
          nearest = cand;
          least = far;
        }
        if (!nearest) break;
        seen.add(nearest);
        prevPoints *= 0.7;
        const [, , low, high] = shapeOf(nearest);
        const to: V3 = [nearest.x, (low + high) / 2, nearest.z];
        const way: V3 = [to[0] - curFrom[0], to[1] - curFrom[1], to[2] - curFrom[2]];
        bounceList.push({ from: curFrom, to, hit: "block", id: nearest.id });
        bounceHits.push({ block: nearest, points: prevPoints, way });
        curBlock = nearest;
        curFrom = to;
      }
    }
  }
  const worth = { weak: 3, block: 2, stone: 1, air: 0 };
  const best = marks.reduce((a, b) => (worth[b.hit] > worth[a.hit] ? b : a));
  f.fired++;
  f.events.push({
    kind: "shot", weapon: hero.weapon, from, ...best,
    more: marks.filter((mark) => mark !== best),
    ...(bounceList.length > 0 ? { bounces: bounceList } : {}),
  });
  const { body, weak: open, most } = SPELLS.gain;
  let gain = 0;
  let landed = blows.size > 0;
  // Pushed the way he looks: right up against him, the way from the barrel could point back.
  for (const [block, blow] of blows) {
    if (block.mood === "held") continue; // the arms have it, and it cannot get away
    gain += Math.min(blow.points, block.health) * (blow.weak ? open : body) * (block.kind === "marionette" ? BOSS.stars : 1);
    strike(f, block, blow, middle);
  }
  for (const { block, points, way } of bounceHits) {
    if (block.mood === "held") continue;
    gain += Math.min(points, block.health) * body * (block.kind === "marionette" ? BOSS.stars : 1);
    strike(f, block, { points, weak: false }, way);
  }
  if (own.splash) {
    const impact = hits.find(({ hit }) => hit.block !== null || hit.stone);
    if (impact) {
      const [sx, sy, sz] = impact.to;
      const radius = own.splash;
      f.events.push({ kind: "splash", x: sx, y: sy, z: sz, radius });
      for (const block of [...f.blocks]) {
        if (block === impact.hit.block || block.mood === "rise" || block.mood === "held" || isAloft(block)) continue;
        const [dx, dz] = [block.x - sx, block.z - sz];
        const far = Math.hypot(dx, dz);
        if (far > radius + KINDS[block.kind].radius) continue;
        landed = true;
        const frac = 0.6 - 0.4 * Math.min(1, far / radius);
        const points = own.damage * frac;
        gain += Math.min(points, block.health) * body * (block.kind === "marionette" ? BOSS.stars : 1);
        block.health -= points;
        if (block.health <= 0) {
          fell(f, block, false, "shot");
          continue;
        }
        if (block.kind === "marionette") continue;
        const flat = Math.hypot(middle[0], middle[2]) || 1;
        const nx = far > 1e-6 ? dx / far : middle[0] / flat;
        const nz = far > 1e-6 ? dz / far : middle[2] / flat;
        const pushMag = KINDS[block.kind].kick * own.push * (0.5 + 0.5 * (1 - Math.min(1, far / radius)));
        block.kx = nx * pushMag;
        block.kz = nz * pushMag;
        if (block.mood !== "lunge") mood(block, "stagger");
      }
    }
  }
  if (!landed) return;
  f.landed++;
  hero.lucidity = Math.min(SPELLS.stars, hero.lucidity + Math.min(most, gain));
}

/** Where one grain goes: the last place, and before it everybody it went through. */
function flight(blocks: readonly Block[], start: V3, from: V3, way: V3, own: Weapon): { to: V3; hit: Hit; far: number }[] {
  const { gun } = TUNE;
  const on = (o: V3, d: V3, far: number): V3 => [o[0] + d[0] * far, o[1] + d[1] * far, o[2] + d[2] * far];
  const list: { to: V3; hit: Hit; far: number }[] = [];
  let left = blocks;
  do {
    let hit = trace(left, start, way, gun.range);
    // A near miss counts for the player, though never as a shot at the weak spot and never through stone.
    if (!hit.block && own.forgive && list.length === 0) {
      const almost = trace(left, start, way, gun.range, own.forgive);
      if (almost.block) hit = { ...almost, weak: false };
    }
    let to = on(start, way, hit.far);
    // Close to the barrel something may stand in the way that the camera looks past.
    const gap: V3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
    const far = Math.hypot(...gap) || 1;
    const straight: V3 = [gap[0] / far, gap[1] / far, gap[2] / far];
    const first = trace(left, from, straight, Math.min(far - 0.05, gun.muzzleReach), 0, true);
    if (first.block || first.stone) {
      hit = first;
      to = on(from, straight, first.far);
    }
    list.push({ to, hit, far: hit.far });
    if (!hit.block || !own.pierces) break;
    left = left.filter((block) => block !== hit.block);
  } while (true);
  return list;
}

/** Takes one out of the fight. */
export function fell(f: Fight, block: Block, weak: boolean, by: "shot" | "angel" | "embrace" | "stand" | "collapse"): void {
  f.felled++;
  f.blocks.splice(f.blocks.indexOf(block), 1);
  const heavy = block.kind === "pursuer" || block.kind === "marionette";
  addDiveBar(f.hero, heavy ? DIVE_BAR.heavyKillGain : DIVE_BAR.killGain);
  if (block.kind === "marionette") {
    f.won = 0;
    // What it let loose goes with it.
    if (f.boss) [f.boss.lanes, f.boss.snare] = [[], null];
    [f.hero.tangled, f.hero.bound] = [0, 0];
  }
  f.events.push({ kind: "fall", x: block.x, z: block.z, heading: block.heading, weak, who: block.kind, id: block.id, way: block.way, by });
}

function strike(f: Fight, block: Block, { points, weak }: Blow, way: V3): void {
  const weapon = WEAPONS[f.hero.weapon];
  const heavy = block.kind === "pursuer";
  block.health -= points;
  const push = KINDS[block.kind].kick * (weak ? 1.7 : 1) * weapon.push * Math.min(1, points / weapon.damage / Math.max(1, weapon.grains / 2));
  const flat = Math.hypot(way[0], way[2]) || 1;
  block.kx = (way[0] / flat) * push;
  block.kz = (way[2] / flat) * push;
  if (block.health <= 0) {
    fell(f, block, weak, "shot");
    return;
  }
  if (block.kind === "marionette") return; // strings snap by themselves
  // The weak spot breaks an attack; a shot at the body only makes it flinch, and nothing stops it once it leaps.
  if (block.mood === "lunge" || (heavy && block.mood !== "chase")) return;
  if ((weak || points >= weapon.breaks) && !heavy) mood(block, "stagger");
  else if (block.mood === "chase" || block.mood === "rest") mood(block, "flinch");
}

export function mood(block: Block, now: Mood): void {
  block.mood = now;
  block.t = 0;
  block.struck = false;
}

/** Whether no tall post stands between two places. */
export function inSight(a: { x: number; z: number }, b: { x: number; z: number }): boolean {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const long = dx * dx + dz * dz || 1;
  return !POSTS.some(({ x, z, r, h }) => {
    const k = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / long));
    return h > 1 && Math.hypot(a.x + dx * k - x, a.z + dz * k - z) < r;
  });
}

/** Keeps a circle on the floor and out of the posts. */
export function settle(at: { x: number; z: number }, r: number): void {
  for (const post of POSTS) {
    const [dx, dz] = [at.x - post.x, at.z - post.z];
    const gap = Math.hypot(dx, dz);
    if (gap >= r + post.r) continue;
    const k = (r + post.r) / (gap || 1);
    at.x = post.x + (gap ? dx * k : r + post.r);
    at.z = post.z + dz * k;
  }
  const out = Math.hypot(at.x, at.z);
  const most = TUNE.floor - r - 0.25;
  if (out > most) {
    at.x *= most / out;
    at.z *= most / out;
  }
}

/** Whether the hero can sprint on this step: Shift held, moving forward or forward-diagonally, and not busy or impeded. */
export function canSprint(hero: Hero, orders: Orders, blocked = false): boolean {
  if (blocked || !orders.sprint) return false;
  if (orders.ahead <= 0.1 || orders.ahead < Math.abs(orders.right) * 0.5) return false;
  if (orders.aim || hero.aiming || orders.fire || hero.cool > 0) return false;
  if (hero.dodging !== null || hero.diving != null || hero.reloading > 0 || hero.casting !== null || hero.tangled > 0) return false;
  const gun = WEAPONS[hero.weapon];
  if (orders.reload && hero.drawing === 0 && hero.shots < gun.shots) return false;
  if (gun.shots === 1 && hero.shots === 0 && hero.drawing === 0) return false;
  return true;
}

function moveHero(f: Fight, orders: Orders): void {
  const { hero } = f;
  const { hero: own, dodge } = TUNE;
  hero.was = { x: hero.x, z: hero.z };
  hero.yaw = orders.yaw;
  hero.pitch = orders.pitch;
  hero.aiming = orders.aim;
  const { weapon: next } = orders;
  if (next && next !== hero.weapon) {
    hero.rounds[hero.weapon] = hero.shots;
    [hero.weapon, hero.shots] = [next, hero.rounds[next]];
    // What he was loading stays unloaded.
    [hero.reloading, hero.cool, hero.drawing] = [0, 0, SWITCH];
    f.events.push({ kind: "switch", weapon: next });
  }
  const gun = WEAPONS[hero.weapon];
  hero.drawing = Math.max(0, hero.drawing - STEP);
  hero.cool = Math.max(0, hero.cool - STEP);
  hero.safe = Math.max(0, hero.safe - STEP);
  hero.dodgeWait = Math.max(0, hero.dodgeWait - STEP);
  hero.tangled = Math.max(0, hero.tangled - STEP);
  hero.bound = Math.max(0, hero.bound - STEP);
  if (hero.reloading > 0) {
    hero.reloading = Math.max(0, hero.reloading - STEP * (f.blanket ? SPELLS.blanket.reloadBoost : 1));
    if (hero.reloading === 0) {
      hero.shots = gun.shots;
      f.events.push({ kind: "loaded" });
    }
  }
  const [sin, cos] = [Math.sin(hero.yaw), Math.cos(hero.yaw)];
  const push = Math.min(1, Math.hypot(orders.ahead, orders.right));
  const size = Math.hypot(orders.ahead, orders.right) || 1;
  const [ahead, right] = [orders.ahead / size, orders.right / size];
  const [wx, wz] = [sin * ahead - cos * right, cos * ahead + sin * right];
  if ((orders.dodge || orders.dive) && !hero.diving && hero.dodgeWait === 0) {
    const { dx, dz, step } = diveDirection(orders.ahead, orders.right, hero.yaw);
    const slowMo = hero.diveBar >= DIVE_BAR.cost - 1e-9;
    hero.diving = { t: 0, dx, dz, step, launchYaw: hero.yaw, y: 0, phase: "launch", slowMo, drained: 0 };
    hero.dodging = 0;
    hero.step = step === "forward" ? "back" : step;
    [hero.dx, hero.dz] = [dx, dz];
    hero.reloading = 0;
    hero.sprinting = false;
    f.events.push({ kind: "dive", step, x: hero.x, z: hero.z, slowMo });
    // A dive tears the noose.
    if (hero.tangled > 0) f.events.push({ kind: "boss", what: "free", blow: false, x: hero.x, z: hero.z });
    hero.tangled = 0;
  }
  const pulled = dragged(f);
  hero.sprinting = canSprint(hero, orders, Boolean(pulled));
  if (hero.diving) {
    const prevPhase = hero.diving.phase;
    hero.diving.t += STEP;
    const t = hero.diving.t;
    hero.diving.phase = divePhase(t);
    hero.diving.y = diveHeight(t);
    const speed = diveSpeed(t - STEP / 2);
    [hero.vx, hero.vz] = [hero.diving.dx * speed, hero.diving.dz * speed];
    hero.dodging = t;
    if (prevPhase !== "slide" && hero.diving.phase === "slide") {
      f.events.push({ kind: "diveLand", x: hero.x, z: hero.z, slowMo: Boolean(hero.diving.slowMo) });
    }
    stepDiveBar(hero);
    if (t >= DIVE.total) {
      hero.diving = null;
      hero.dodging = null;
      hero.dodgeWait = dodge.wait;
    }
  } else if (pulled) {
    stepDiveBar(hero);
    hero.vx = near(hero.vx, pulled.vx, own.quick);
    hero.vz = near(hero.vz, pulled.vz, own.quick);
  } else {
    stepDiveBar(hero);
    const top = hero.aiming ? own.aimed : hero.sprinting ? own.sprint : own.run;
    const speed = push * top;
    const quick = hero.sprinting && Math.hypot(hero.vx, hero.vz) < speed ? own.sprintQuick : own.quick;
    hero.vx = near(hero.vx, wx * speed, quick);
    hero.vz = near(hero.vz, wz * speed, quick);
  }
  hero.x += hero.vx * STEP;
  hero.z += hero.vz * STEP;
  for (const block of f.blocks) {
    if (block.mood === "rise" || (hero.diving && hero.diving.t <= DIVE.slide) || isAloft(block)) continue;
    const [dx, dz] = [hero.x - block.x, hero.z - block.z];
    const gap = Math.hypot(dx, dz);
    // The Phone hangs above his shoulders, but the barrel must not go through it.
    const least = block.kind === "phone" ? 0.75 : own.radius + KINDS[block.kind].radius;
    if (gap >= least) continue;
    const k = (least - gap) / (gap || 1);
    hero.x += gap ? dx * k : least;
    hero.z += dz * k;
  }
  settle(hero, own.radius);

  if (orders.cast) {
    cast(f, orders.cast, orders);
    if (hero.casting) hero.sprinting = false;
  }

  const load = (): void => {
    hero.reloading = gun.reload;
    hero.sprinting = false;
    f.events.push({ kind: "reload" });
  };
  if (hero.drawing > 0) return;
  if (!hero.diving && orders.reload && hero.reloading === 0 && hero.shots < gun.shots) load();
  // One with a single shot is loaded again as soon as the last one is out.
  if (!hero.diving && gun.shots === 1 && hero.shots === 0 && hero.reloading === 0 && hero.cool === 0) load();
  if (!orders.fire || hero.cool > 0 || hero.reloading > 0) return;
  if (hero.shots === 0) {
    if (!hero.diving) load();
    return;
  }
  hero.shots--;
  hero.cool = gun.every;
  shoot(f, orders.eye);
  if (hero.shots === 0) f.events.push({ kind: "empty" });
}

/** Hurt by nothing: while he dodges, and for a moment after a blow. */
export const isSafe = ({ dodging, safe }: Hero): boolean => safe > 0 || (dodging !== null && dodging <= TUNE.dodge.safe);

export function hurt(f: Fight, damage: number, x: number, z: number): void {
  const { hero } = f;
  const dealt = f.blanket ? damage * SPELLS.blanket.armor : damage;
  hero.health = Math.max(0, hero.health - dealt);
  hero.safe = TUNE.hero.safe;
  f.events.push({ kind: "hurt", x, z });
}

export function heal(f: Fight, points: number): void {
  f.hero.health = Math.min(TUNE.hero.health, f.hero.health + points);
}

/** Whether it stands against a post, or the rim, with its face to it. */
export function blocked({ x, z, heading }: Block, r: number, rim = true): boolean {
  const [ax, az] = [x + Math.sin(heading) * 0.12, z + Math.cos(heading) * 0.12];
  return (rim && Math.hypot(ax, az) > TUNE.floor - r - 0.25) || POSTS.some((post) => Math.hypot(ax - post.x, az - post.z) < r + post.r);
}

function moveRing(f: Fight, ring: Ring, dt: number): boolean {
  const { hero } = f;
  ring.was = { x: ring.x, z: ring.z };
  ring.t += dt;
  ring.x += Math.sin(ring.heading) * RING.speed * dt;
  ring.z += Math.cos(ring.heading) * RING.speed * dt;
  if (Math.hypot(ring.x - hero.x, ring.z - hero.z) < RING.radius && !isSafe(hero)) {
    hurt(f, KINDS.phone.damage, ring.x, ring.z);
    return false;
  }
  return ring.t < RING.lasts && !POSTS.some(({ x, z, r: wide, h }) => h > RING.up && Math.hypot(ring.x - x, ring.z - z) < wide);
}

function moveBlock(f: Fight, block: Block, dt: number): void {
  if (block.kind === "marionette") return moveMarionette(f, block, dt, () => chance(f));
  const { hero } = f;
  const own = KINDS[block.kind];
  const [far, heavy] = [block.kind === "phone", block.kind === "pursuer"];
  const slams = block.slams && heavy;
  block.was = { x: block.x, z: block.z };
  block.t += dt;
  if (block.mood === "held") return;
  const [dx, dz] = [hero.x - block.x, hero.z - block.z];
  const gap = Math.hypot(dx, dz) || 1;
  const toHero = Math.atan2(dx, dz);
  let [vx, vz] = [0, 0];
  const after = (seconds: number, now: Mood): void => {
    if (block.t >= seconds) mood(block, now);
  };
  switch (block.mood) {
    case "rise":
      after(own.rise, "chase");
      break;
    case "chase": {
      block.heading += turnTo(block.heading, toHero) * (1 - 0.8 ** (dt / STEP));
      // One from afar and two up close, never more.
      const attacking = f.blocks.filter(({ mood: m, kind }) => (m === "windup" || m === "lunge") && (kind === "phone") === far).length;
      const free = attacking < (far ? 1 : TUNE.attackers);
      if (free && gap < own.near && (!(far || heavy) || block.t > 0.8)) {
        mood(block, "windup");
        block.slams = heavy && gap < PURSUER.close && inSight(block, hero);
        f.events.push({ kind: "windup", x: block.x, z: block.z, heading: block.heading, who: block.kind, id: block.id, slams: block.slams });
        break;
      }
      // The two nearest come on; the rest keep a ring around him and circle.
      const closer = f.blocks.filter((other) => other !== block && other.mood !== "rise" && other.kind !== "phone" && Math.hypot(hero.x - other.x, hero.z - other.z) < gap).length;
      const wait = far || (!heavy && (!free || closer >= TUNE.attackers));
      const inward = wait ? Math.max(-1, Math.min(1, (gap - own.ring) * 1.5)) : 1;
      const around = wait ? 0.55 * block.side * (1 - Math.abs(inward) * 0.6) : 0;
      vx = ((dx / gap) * inward + (dz / gap) * around) * own.speed;
      vz = ((dz / gap) * inward - (dx / gap) * around) * own.speed;
      break;
    }
    case "windup":
      // It follows him until shortly before it leaps, so that a late dodge is worth more than an early one.
      if (block.t < (slams ? PURSUER.raise : own.windup) * 0.7) block.heading += turnTo(block.heading, toHero) * (1 - 0.75 ** (dt / STEP));
      if (block.t < (slams ? PURSUER.raise : own.windup)) break;
      mood(block, "lunge");
      f.events.push({ kind: "lunge", x: block.x, z: block.z, heading: block.heading, who: block.kind, id: block.id, slams: block.slams });
      if (far) {
        const at = { x: block.x + Math.sin(block.heading) * 0.4, z: block.z + Math.cos(block.heading) * 0.4 };
        f.rings.push({ ...at, was: { ...at }, heading: Math.atan2(hero.x - at.x, hero.z - at.z), t: 0 });
      }
      break;
    case "lunge": {
      const speed = slams ? 0 : own.lungeSpeed;
      vx = Math.sin(block.heading) * speed;
      vz = Math.cos(block.heading) * speed;
      // The fists come down a little before the end, some way in front of him.
      const [sx, sz] = [dx - Math.sin(block.heading) * PURSUER.slamAhead, dz - Math.cos(block.heading) * PURSUER.slamAhead];
      const near_ = slams ? block.t >= PURSUER.hurts[0] && block.t <= PURSUER.hurts[1] && Math.hypot(sx, sz) < PURSUER.slamReach && inSight(block, hero) : !far && gap < own.reach;
      if (!block.struck && near_ && !isSafe(hero)) {
        block.struck = true;
        hurt(f, own.damage, block.x, block.z);
      }
      // A charge ends at a post or the rim: he runs himself to a stop.
      const stopped = heavy && !slams && block.t > 0.15 && (block.struck || blocked(block, own.radius));
      if (block.t < (slams ? PURSUER.slam : own.lunge) && !stopped) break;
      block.rests = heavy && !slams && !block.struck ? PURSUER.kneel : own.rest;
      mood(block, "rest");
      break;
    }
    case "rest":
      after(block.rests, "chase");
      break;
    case "flinch":
      after(own.flinch, "chase");
      break;
    case "stagger":
      after(own.stagger, "chase");
      break;
  }
  const [sin, cos] = [Math.sin(block.heading), Math.cos(block.heading)];
  block.pace = { ahead: vx * sin + vz * cos, left: vx * cos - vz * sin };
  block.x += (vx + block.kx) * dt;
  block.z += (vz + block.kz) * dt;
  block.way += block.pace.ahead * dt;
  block.kx = near(block.kx, 0, 0.06, dt);
  block.kz = near(block.kz, 0, 0.06, dt);
  for (const other of f.blocks) {
    if (other === block || other.mood === "rise" || block.mood === "rise") continue;
    const [ox, oz] = [block.x - other.x, block.z - other.z];
    const apart = Math.hypot(ox, oz);
    const least = own.radius + KINDS[other.kind].radius + 0.15;
    if (apart >= least || apart === 0) continue;
    if (heavy && other.kind !== "pursuer") continue; // he does not give way
    const k = ((least - apart) / apart) * 0.5;
    block.x += ox * k;
    block.z += oz * k;
  }
  // It stops short of him when it leaps, and does not stand in him while it rests.
  if (own.stops && (block.mood === "lunge" || block.mood === "rest")) {
    const [ox, oz] = [block.x - hero.x, block.z - hero.z];
    const apart = Math.hypot(ox, oz) || 1;
    if (apart < own.stops) {
      const back = Math.min(own.stops - apart, own.lungeSpeed * dt);
      block.x += (ox / apart) * back;
      block.z += (oz / apart) * back;
    }
  }
  settle(block, own.radius);
}

/** How many there should be by now. */
export const crowdOf = (felled: number): number => Math.min(TUNE.crowd.most, TUNE.crowd.first + Math.floor(felled / TUNE.crowd.each));

/** Who comes next: Intruders alone at first, then a Phone, a pack of Teeth, and at last the Pursuer. */
export function nextKind(f: Fight): Kind {
  if (!f.dream) return "block";
  const here = (kind: Kind): number => f.blocks.filter((one) => one.kind === kind).length;
  if (f.felled >= 14 && f.ids % 9 === 0 && here("pursuer") === 0) return "pursuer";
  if (f.felled >= 4 && here("phone") < (f.felled >= 12 ? 2 : 1) && f.ids % 3 === 0) return "phone";
  if (f.felled >= 8 && Math.floor(f.ids / 4) % 2 === 0) return "teeth";
  return "intruder";
}

function bringMore(f: Fight): void {
  if (f.boss || f.run) return;
  if (f.blocks.length >= crowdOf(f.felled) || f.time < f.nextRise) return;
  f.nextRise = f.time + TUNE.crowd.pause;
  bring(f, nextKind(f));
}

function bring(f: Fight, kind: Kind): void {
  const at = { x: 0, z: 0 };
  // The floor is wide enough that a few tries always find a place; the far side is one for certain.
  for (let i = 0; i < 12; i++) {
    const turn = i < 11 ? chance(f) * Math.PI * 2 : Math.atan2(-f.hero.x, -f.hero.z);
    at.x = Math.sin(turn) * (TUNE.floor - 1.6);
    at.z = Math.cos(turn) * (TUNE.floor - 1.6);
    const free = f.blocks.every((other) => Math.hypot(other.x - at.x, other.z - at.z) > 1.4);
    if (free && Math.hypot(at.x - f.hero.x, at.z - f.hero.z) >= TUNE.crowd.clear) break;
  }
  f.blocks.push({
    kind, slams: false, rests: 0, way: 0,
    id: f.ids++, ...at, was: { ...at }, heading: Math.atan2(f.hero.x - at.x, f.hero.z - at.z), health: KINDS[kind].health,
    mood: "rise", t: 0, kx: 0, kz: 0, side: chance(f) < 0.5 ? 1 : -1, struck: false, pace: { ahead: 0, left: 0 },
  });
  const { id, heading } = f.blocks.at(-1)!;
  f.events.push({ kind: "rise", ...at, heading, who: kind, id, slams: false });
}

/** He is whole and loaded, and stands where the last fight begins. */
function stage(f: Fight): void {
  const { hero } = f;
  Object.assign(hero, { ...MIDNIGHT.hero, was: { ...MIDNIGHT.hero }, vx: 0, vz: 0, yaw: 0, pitch: 0, aiming: false, sprinting: false, diving: null, diveBar: DIVE_BAR.max, dodgeWait: 0, health: TUNE.hero.health, lucidity: SPELLS.stars, dodging: null, casting: null, reloading: 0 });
  for (const name of WEAPON_NAMES) hero.rounds[name] = WEAPONS[name].shots;
  hero.shots = hero.rounds[hero.weapon];
  f.events.push({ kind: "staged" });
}

/** One step of the run: who comes, when the hour strikes, and midnight. */
function moveRun(f: Fight): void {
  const { run } = f;
  if (!run || f.hero.health <= 0) return;
  const was = run.t;
  run.t += STEP;
  const enter = (phase: Run["phase"]): void => void Object.assign(run, { phase, t: 0 });
  const passes = (when: number): boolean => was < when && run.t >= when;
  switch (run.phase) {
    case "starts":
      if (run.t >= RUN.starts) enter("fight");
      break;
    case "fight": {
      const { most, comes } = WAVES[run.wave]!;
      const [kind] = run.queue;
      run.fell = comes.length - run.queue.length - f.blocks.length;
      if (!kind && f.blocks.length === 0) {
        f.hero.health = Math.min(TUNE.hero.health, f.hero.health + RUN.heals);
        f.hero.lucidity = Math.min(SPELLS.stars, f.hero.lucidity + RUN.stars);
        enter("rest");
        // The twelfth hour is kept for midnight itself.
        if (run.wave < WAVES.length - 1) f.events.push({ kind: "hour", hour: FIRST_HOUR + run.wave + 1 });
      } else if (kind && f.blocks.length < most && run.t >= run.next) {
        run.queue.shift();
        run.next = run.t + (kind === "teeth" ? RUN.pack : RUN.pause);
        bring(f, kind);
      }
      break;
    }
    case "rest":
      if (run.t < RUN.rest || f.embrace || f.angel || f.collapse) break;
      Object.assign(run, createWave(run.wave + 1));
      if (run.wave < WAVES.length) f.events.push({ kind: "wave", wave: run.wave });
      else {
        if (f.sight) f.events.push({ kind: "sight-ends" });
        if (f.blanket) f.events.push({ kind: "blanket-ends" });
        [f.sight, f.stand, f.blanket, f.collapse, f.rings] = [null, null, null, null, []];
        f.events.push({ kind: "midnight" });
      }
      break;
    case "midnight":
      MIDNIGHT.strikes.forEach((when, i) => passes(when) && f.events.push({ kind: "strike", nth: i + 1 }));
      if (passes(MIDNIGHT.stages)) stage(f);
      if (run.t >= MIDNIGHT.rises && !f.boss) summon(f, MIDNIGHT.boss);
      if (run.t < MIDNIGHT.ends) break;
      enter("boss");
      f.events.push({ kind: "boss-fight" });
      break;
    case "boss":
  }
}
/** On to the fight: the Marionette stands there, and he in front of it. */
export function skipMidnight(f: Fight): void {
  if (f.run?.phase !== "midnight") return;
  if (f.run.t < MIDNIGHT.stages) stage(f);
  if (!f.boss) summon(f, MIDNIGHT.boss);
  Object.assign(f.blocks[0]!, { mood: "chase", t: 0 });
  Object.assign(f.run, { phase: "boss", t: 0 });
  f.events.push({ kind: "boss-fight" });
}

/** One step of the fight. */
export function advance(f: Fight, orders: Orders): void {
  if (f.over) return;
  f.time += STEP;
  // At midnight he stands and stares.
  const stares = f.run?.phase === "midnight";
  moveHero(f, stares ? { ahead: 0, right: 0, yaw: f.hero.yaw, pitch: 0, eye: orders.eye, aim: false, fire: false, dodge: false, reload: false } : orders);
  moveSpells(f);
  const dt = STEP * (paceOf(f) / divePaceOf(f.hero.diving));
  for (const block of [...f.blocks]) {
    // It has come down, and hangs there until the scene is over.
    if (stares && block.mood === "chase") Object.assign(block, { t: 0, was: { x: block.x, z: block.z }, pace: { ahead: 0, left: 0 } });
    else moveBlock(f, block, dt * slowOf(f, block));
  }
  f.rings = f.rings.filter((ring) => moveRing(f, ring, dt));
  moveStrings(f, dt);
  bringMore(f);
  moveRun(f);
  if (f.won !== null && f.hero.health > 0) {
    if ((f.won += STEP) < BOSS.ends) return;
    f.over = true;
    f.events.push({ kind: "won" });
    return;
  }
  if (f.hero.health > 0) return;
  f.over = true;
  f.events.push({ kind: "over" });
}
