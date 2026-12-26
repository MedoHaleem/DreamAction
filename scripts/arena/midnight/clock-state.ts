import type { V3 } from "../../../src/arena/banisher";
import { MIDNIGHT } from "../../../src/arena/waves";

/** What the great clock is doing: how its hands stand, how far it is open, how hot and how loud it is. No WebGL here. */

/** Where the middle of its dial is, and how wide the dial is, in metres. It faces the arena, towards -z. */
export const GREAT = { x: 0, y: 17, z: 78, wide: 40 } as const;

export interface ClockScene {
  /** What it shows: 8 at first, 12 at midnight. */
  hour: number;
  /** Seconds since it last struck; null before that. `loud` is 0.4 for an hour between two waves and 1 for the twelfth stroke. */
  struck: { t: number; loud: number } | null;
  /** Seconds since midnight began, while the scene runs; see `MIDNIGHT` in `src/arena/waves.ts`. */
  midnight: number | null;
  /** Which part of the fight with the Marionette it is; null while there is none. */
  boss: 0 | 1 | 2 | null;
  /** Seconds since the Marionette fell. */
  fallen: number | null;
  eye: V3;
  /** Seconds on the clock of the page, and since the last picture. */
  clock: number;
  dt: number;
}

export const TURN = Math.PI * 2;
export const held = (k: number): number => Math.max(0, Math.min(1, k));
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
export const smooth = (from: number, to: number, t: number): number => {
  const k = held((t - from) / (to - from));
  return k * k * (3 - 2 * k);
};
/** From 0 to 1, a little past it and back, like something heavy that is stopped by a spring. */
export const heave = (k: number, past = 1.2): number => 1 + (past + 1) * (held(k) - 1) ** 3 + past * (held(k) - 1) ** 2;
/** A number from 0 to 1 that is always the same for the same things. */
export function odd(k: number, more = 0): number {
  let t = Math.imul(k + 1, 0x9e3779b1) ^ Math.imul(more + 1, 0x85ebca6b);
  t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d);
  t = Math.imul(t ^ (t >>> 12), 0x297a2d39);
  return ((t ^ (t >>> 15)) >>> 0) / 4294967296;
}
const nearer = (from: number, to: number, rate: number, dt: number): number => to + (from - to) * Math.exp(-rate * dt);

// ---------- Midnight, by its seconds ----------

const { strikes, opens } = MIDNIGHT;
/** Both hands meet at twelve a moment before the first stroke. */
export const SLAM = strikes[0] - 0.12;
/** From here everything holds its breath until the twelfth stroke. */
export const HUSH = 7;
/** How long the rings take to open. */
export const OPENING = 1.05;
/** Which part of that time each of them has: it goes outwards from the heart, ring after ring. */
export const TURNS = { iris: [0, 0.46], hands: [0.02, 0.4], inner: [0.06, 0.66], middle: [0.2, 0.72], dial: [0.34, 0.84], rim: [0.46, 1] } as const;
export const turnOf = (open: number, part: keyof typeof TURNS): number => held((open - TURNS[part][0]) / (TURNS[part][1] - TURNS[part][0]));
/** Before the twelfth stroke it draws in its breath, and all of it with it: 0..1. */
export const inhaled = (t: number): number => (t < opens ? smooth(HUSH + 0.1, opens - 0.05, t) : 1 - smooth(opens, opens + 0.14, t));

/** How far both hands are from twelve, in radians, when midnight begins as they stand `from`. They draw back first, then rush. */
export function rushAt(t: number, from: Hands): Hands {
  const back = { long: Math.min(from.long - 0.3, -2.5), short: Math.min(from.short - 0.1, -0.62) };
  const turns = 0.52;
  if (t < turns) {
    const k = smooth(0, turns, t);
    return { long: mix(from.long, back.long, k), short: mix(from.short, back.short, k) };
  }
  if (t < SLAM) {
    const k = 1 - ((t - turns) / (SLAM - turns)) ** 2.2;
    return { long: back.long * k, short: back.short * k };
  }
  const bounce = Math.exp(-(t - SLAM) * 9) * Math.abs(Math.sin((t - SLAM) * 24));
  return { long: -0.13 * bounce, short: 0.06 * bounce };
}
/** 0 closed, 1 open. */
export const openAt = (t: number): number => held((t - opens) / OPENING);
/** How many of the twelve strokes have sounded. */
export const strokesAt = (t: number): number => strikes.filter((at) => t >= at).length;
/** How brightly an hour is lit, 1 to 12: it flares up with its own stroke and stays. */
export function lampAt(hour: number, t: number): number {
  const since = t - strikes[hour - 1]!;
  if (since < 0) return 0;
  const lit = (0.95 + 1.5 * Math.exp(-since * 5)) * smooth(0, 0.05, since);
  const hush = t < opens ? 1 - 0.5 * smooth(HUSH - 0.1, HUSH + 0.2, t) : 1;
  return lit * hush + (t >= opens ? 1.4 * Math.exp(-(t - opens) * 2.2) * smooth(opens, opens + 0.05, t) : 0);
}
/** How fast the wheels turn, in teeth a second. */
export function raceAt(t: number): number {
  // While the hands draw back it slows down; as they rush, the wheels are torn round against them, and the slam stops them dead.
  if (t < SLAM) return mix(1.6, -11, smooth(0.35, 1.15, t));
  if (t < SLAM + 0.25) return 0;
  if (t < opens) return mix(1.6, 13, smooth(1.6, 6.7, t) ** 1.2) * (1 - smooth(HUSH - 0.12, HUSH + 0.02, t));
  return mix(9, 3.2, smooth(opens, MIDNIGHT.ends, t)) * smooth(opens, opens + 0.25, t);
}
/** How hot the metal is, 0..1, and how bright the heart: 1 is its glow at eleven o'clock, 4 is naked. */
export function heatAt(t: number): number {
  if (t < opens) return mix(0.1, 0.62, smooth(1.5, 6.7, t));
  return mix(0.85, 0.42, smooth(opens + 0.2, opens + 1.6, t));
}
export function heartLight(t: number): number {
  if (t >= opens) return mix(4.4, 2.7, smooth(opens + 0.1, MIDNIGHT.ends, t));
  const last = strikes.filter((at) => at <= t).at(-1);
  const calm = mix(1.4, 2.2, strokesAt(t) / 11) + (last === undefined ? 0 : 0.9 * Math.exp(-(t - last) * 6));
  return mix(calm, 0.35, smooth(HUSH - 0.05, HUSH + 0.35, t));
}

// ---------- How it goes to pieces, by the seconds since the Marionette fell ----------

/** Its heart swells once more and bursts. */
export const BURSTS = 0.42;
/** When the leaf that is `share` of the way round falls shut, and how long that takes. */
export const SHUTS = { first: 0.85, over: 1.9, takes: 0.28 } as const;
export const shutsAt = (share: number): number => SHUTS.first + SHUTS.over * share;
/** 0 open, 1 shut: it falls faster and faster, slams, and springs back a little twice. */
export function shutAt(t: number, share: number): number {
  const since = t - shutsAt(share);
  if (since < SHUTS.takes) return held(since / SHUTS.takes) ** 2.2;
  const after = since - SHUTS.takes;
  return 1 - 0.11 * Math.exp(-after * 8) * Math.abs(Math.sin(after * 15));
}
/** What tears loose and falls out of the sky for good: leaves of the rim, by their number, and one of the great wheels, by its place among all wheels. */
export const LOOSE = { leaves: new Map([[1, 0.62], [5, 1.05], [9, 1.7]]), wheels: new Map([[8, 0.42]]) } as const;
/** What only drifts away, slowly, once all is quiet: leaves of the rim and a wheel. */
export const ADRIFT = { leaves: new Map([[2, 2], [6, 2.5], [11, 2.2], [8, 2.9], [3, 3.3]]), wheels: new Map([[6, 3.6]]) } as const;
/** How far something adrift has gone, 0..1: it hardly seems to begin, and never quite stops. */
export const driftBy = (since: number): number => (since <= 0 ? 0 : 1 - Math.exp((-0.15 * since * since) / (since + 1.4)));
/** The hands hang over the naked heart; when that bursts, nothing holds them. */
export const DROPS = { at: 0.5, takes: 0.4 } as const;
/** How far something torn loose has fallen, in metres: it hangs on by a tooth for a moment, then nothing holds it. */
export const fallenBy = (since: number): number => (since <= 0 ? 0 : 0.5 * smooth(0, 0.16, since) + 7.5 * Math.max(0, since - 0.22) ** 2);

// ---------- The clock from picture to picture ----------

export type Mode = "hours" | "midnight" | "boss" | "fallen";
export interface Hands {
  /** Radians past twelve, clockwise as he sees it. */
  long: number;
  short: number;
}
export interface Stroke {
  t: number;
  loud: number;
  /** The hour that lights up with it, at midnight: its ring of light leaves that one free. */
  hour?: number;
}
/** A blow that runs outwards through cloud and cloth. */
export interface Kick {
  t: number;
  amp: number;
}
export interface Machine {
  mode: Mode | null;
  hour: number;
  hands: Hands;
  /** How they stood as midnight began. */
  from: Hands;
  /** How far the rim, the middle and the inner ring have turned, in teeth, and how many teeth a second they go. */
  turned: number;
  pace: number;
  /** 0..1: how hot the metal is, how far the rings are open, how thick the storm; the heart's light, 0..4. */
  heat: number;
  open: number;
  /** How far it was open when it began to break down. */
  opened: number;
  storm: number;
  heart: number;
  /** How much of its colour is seen: less while others fight in front of it. */
  shade: number;
  /** How brightly each hour is lit, one o'clock first. */
  lamps: number[];
  /** The shudder that a stroke leaves behind: about 1 at its worst. */
  quake: number;
  /** The strokes that still run through it, and every blow, the slam of the hands among them. */
  strokes: Stroke[];
  kicks: Kick[];
  /** How much of its red has turned to dawn, and how far the birds have fled, 0..1. */
  dawn: number;
  fled: number;
  /** Seconds since the twelfth stroke, and since it began to break down. */
  burst: number | null;
  fallen: number | null;
  /** Seconds of its own for cloth and clouds: they stand still while it holds its breath. */
  air: number;
  clock: number;
  /** Seconds of the heart's own, faster when it is awake. */
  beat: number;
  speeds: { hour: number; quake: number };
  last: { struck: number | null; midnight: number; fallen: number; seen: number | null };
}

export const createMachine = (): Machine => ({
  mode: null, hour: 8, hands: { long: 0, short: 0 }, from: { long: -TURN / 12, short: -TURN / 144 }, turned: 0, pace: 0, heat: 0, open: 0, opened: 0, storm: 0, heart: 0, shade: 0.85, lamps: Array.from({ length: 12 }, () => 0),
  quake: 0, strokes: [], kicks: [], dawn: 0, fled: 0, burst: null, fallen: null, air: 0, clock: 0, beat: 0, speeds: { hour: 0, quake: 0 }, last: { struck: null, midnight: 0, fallen: 0, seen: null },
});

interface Goal {
  pace: number;
  heat: number;
  storm: number;
  heart: number;
  shade: number;
  lamp: (hour: number) => number;
}
const modeOf = ({ midnight, boss, fallen }: ClockScene): Mode => (fallen !== null ? "fallen" : midnight !== null ? "midnight" : boss !== null ? "boss" : "hours");

/** What it is on its way to. */
function goalOf(scene: ClockScene, mode: Mode): Goal {
  const { hour, clock } = scene;
  if (mode === "midnight") {
    const t = scene.midnight!;
    return { pace: raceAt(t), heat: heatAt(t), storm: t < opens ? mix(0.72, 0.9, smooth(1.5, 7, t)) : 1, heart: heartLight(t), shade: 1, lamp: (n) => lampAt(n, t) };
  }
  if (mode === "boss") {
    const angry = scene.boss!;
    const flicker = 0.85 + 0.15 * Math.sin(clock * (3 + angry * 2.5)) * Math.sin(clock * 1.7);
    return { pace: [1.4, 2.6, 4.5][angry]!, heat: [0.24, 0.36, 0.5][angry]!, storm: [0.8, 0.9, 1][angry]!, heart: [1.3, 1.65, 2.05][angry]! * flicker, shade: [0.5, 0.54, 0.6][angry]!, lamp: () => [0.34, 0.48, 0.66][angry]! * flicker };
  }
  if (mode === "fallen") {
    const t = scene.fallen!;
    // It gutters like a lamp that runs out of oil.
    const gutter = (1 - smooth(0.6, 3, t)) * (0.55 + 0.45 * Math.sin(t * 31) * Math.sin(t * 13 + 1));
    const heart = t < BURSTS ? mix(1.4, 4.2, smooth(0, BURSTS, t)) : 0.1 + 0.8 * gutter + 3 * Math.exp(-(t - BURSTS) * 5);
    return { pace: 0.35 * smooth(2.2, 3.5, t), heat: 0.3 * (1 - smooth(0, 2.2, t)), storm: mix(0.8, 0.46, smooth(0.6, 3.6, t)), heart, shade: mix(0.55, 0.86, smooth(1.4, 4.5, t)), lamp: (n) => (t < 0.4 + 0.17 * ((n * 5) % 12) ? 0.5 * (0.6 + 0.4 * Math.sin(t * 40 + n)) : 0) };
  }
  const awake = held((hour - 8) / 4);
  const now = Math.floor(hour + 1e-6);
  return { pace: mix(0.7, 1.7, awake), heat: 0.14 * awake * awake, storm: mix(0.36, 0.72, awake), heart: mix(0.8, 1.75, awake), shade: 0.84, lamp: (n) => (n === now ? 0.85 : n >= 8 && n < now ? 0.3 : 0) };
}

/** How the hands go on past midnight once it has broken down: a minute at a time, each with a knock. */
export function pastMidnight(t: number): number {
  const minutes = t < 0.9 ? 0 : t < 3.6 ? (t - 0.9) / 0.4 : 6.75 + (t - 3.6) * 0.5;
  return (Math.floor(minutes) + heave((minutes % 1) * 2.2, 2)) / 60 * (minutes > 0 ? 1 : 0);
}

const STEP = 1 / 240;
/** One picture on. A new run, or a scene that begins in the middle, is there at once; everything else gets there by moving. */
export function advance(m: Machine, now: ClockScene): Machine {
  const { dt, struck, midnight } = now;
  // The page counts only until the victory is announced; what drifts away goes on drifting.
  const seen = now.fallen;
  const on = seen === null ? null : m.fallen === null || m.last.seen === null || seen < m.last.seen - 1e-6 ? seen : m.fallen + (seen > m.last.seen + 1e-6 ? seen - m.last.seen : seen > 3.4 ? dt : 0);
  m.last.seen = seen;
  const scene: ClockScene = { ...now, fallen: on };
  const mode = modeOf(scene);
  const cut = m.mode === null
    || (mode === "hours" && (m.mode !== "hours" || scene.hour < m.hour - 0.4 || scene.hour > m.hour + 1.3))
    || (mode === "midnight" && (m.mode === "midnight" ? midnight! < m.last.midnight - 1e-6 : m.mode !== "hours" || midnight! > 0.5))
    || (mode === "boss" && m.mode !== "boss" && m.mode !== "midnight");
  if (mode === "midnight" && m.mode !== "midnight") {
    const over = m.hands.long / TURN - Math.floor(m.hands.long / TURN + 1e-9);
    m.from = m.mode === "hours" && !cut ? { long: (over < 1e-6 ? -1 : over - 1) * TURN, short: m.hands.short - TURN } : { long: -TURN / 12, short: -TURN / 144 };
  }
  m.mode = mode;
  m.clock = scene.clock;
  if (cut) Object.assign(m, { strokes: [], kicks: [], quake: 0, hour: scene.hour }), Object.assign(m.speeds, { hour: 0, quake: 0 }), (m.last.struck = null);

  // The hands.
  if (mode === "hours") {
    for (let left = dt; left > 1e-9; left -= STEP) {
      const h = Math.min(STEP, left);
      m.speeds.hour = Math.max(-0.7, Math.min(0.7, m.speeds.hour + ((scene.hour - m.hour) * 27 - m.speeds.hour * 4.1) * h));
      m.hour += m.speeds.hour * h;
    }
    m.hands = { long: (m.hour % 1) * TURN, short: (m.hour / 12) * TURN };
  } else if (mode === "midnight") m.hands = rushAt(midnight!, m.from);
  else {
    const goal = mode === "fallen" ? pastMidnight(scene.fallen!) : 0;
    const now = (angle: number): number => angle - Math.round(angle / TURN) * TURN;
    m.hands = { long: cut ? goal * TURN : nearer(now(m.hands.long), goal * TURN, 22, dt), short: cut ? (goal / 12) * TURN : nearer(now(m.hands.short), (goal / 12) * TURN, 22, dt) };
  }

  const goal = goalOf(scene, mode);
  const towards = (from: number, to: number, rate: number): number => (cut ? to : nearer(from, to, rate, dt));
  const quick = mode === "midnight";
  m.pace = towards(m.pace, goal.pace, quick ? 22 : 2.5);
  m.heat = towards(m.heat, goal.heat, quick ? 9 : 2);
  m.storm = towards(m.storm, goal.storm, quick ? 3 : 0.9);
  m.heart = towards(m.heart, goal.heart, quick ? 26 : mode === "fallen" ? 14 : 3);
  m.shade = towards(m.shade, goal.shade, quick ? 4 : 1.6);
  m.dawn = mode === "fallen" ? smooth(1.5, 5, scene.fallen!) : 0;
  // From the first stroke of midnight on the birds are gone, until it is over.
  const flees = mode === "midnight" ? smooth(1.4, 5, midnight!) : mode === "boss" ? 1 : mode === "fallen" ? 1 - smooth(2.4, 8, scene.fallen!) : 0;
  m.fled = towards(m.fled, flees, 6);
  m.lamps = m.lamps.map((lamp, i) => towards(lamp, goal.lamp(i + 1), quick ? 40 : 5));
  m.fallen = scene.fallen;
  if (mode === "midnight") m.open = openAt(midnight!);
  else if (mode === "boss") m.open = cut ? 1 : Math.min(1, m.open + dt / OPENING);
  else if (mode === "fallen") m.open = Math.min(cut ? 1 : m.open, 1 - held((scene.fallen! - 1.1) / 2.1));
  else m.open = 0;
  if (mode !== "fallen") m.opened = m.open;
  else if (cut) m.opened = 1;
  m.burst = mode === "midnight" && midnight! >= opens ? midnight! - opens : null;

  // Strokes.
  const kick = (amp: number): void => void (m.kicks = [...m.kicks, { t: 0, amp }].slice(-6));
  m.kicks = m.kicks.map(({ t, amp }) => ({ t: t + dt, amp })).filter(({ t }) => t < 2.6);
  if (mode === "midnight" && !cut && m.last.midnight < SLAM && midnight! >= SLAM) kick(0.75), (m.speeds.quake -= 22);
  m.last.midnight = midnight ?? 0;
  m.strokes = m.strokes.map((stroke) => ({ ...stroke, t: stroke.t + dt })).filter(({ t }) => t < 3);
  if (struck && (m.last.struck === null || struck.t < m.last.struck - 1e-6) && struck.t < 0.3) {
    m.strokes = [...m.strokes, { ...struck, ...(mode === "midnight" ? { hour: strokesAt(midnight!) } : {}) }].slice(-6);
    m.speeds.quake += struck.loud * 52;
    kick(struck.loud);
  }
  m.last.struck = struck?.t ?? null;
  // Whatever slams shut or tears loose shakes all of it.
  if (mode === "fallen") {
    const [from, to] = [cut ? scene.fallen! : m.last.fallen, scene.fallen!];
    const passed = (at: number): boolean => from < at && to >= at;
    for (let i = 0; i < 12; i++) if (passed(shutsAt(i / 12) + SHUTS.takes)) m.speeds.quake += i % 2 ? -11 : 14;
    for (const at of [BURSTS, ...LOOSE.leaves.values()]) if (passed(at)) m.speeds.quake += at === BURSTS ? 30 : 10;
    if (passed(BURSTS)) kick(1);
    if (passed(DROPS.at + DROPS.takes)) m.speeds.quake += 16;
  }
  m.last.fallen = scene.fallen ?? 0;
  for (let left = dt; left > 1e-9; left -= STEP) {
    const h = Math.min(STEP, left);
    m.speeds.quake += (-m.quake * 36 * 36 - m.speeds.quake * 6) * h;
    m.quake += m.speeds.quake * h;
  }

  m.turned += m.pace * dt;
  const hush = mode === "midnight" && midnight! < opens ? 1 - smooth(HUSH - 0.1, HUSH + 0.1, midnight!) : 1;
  m.air += dt * hush * (mode === "midnight" ? mix(1, 1.9, m.heat) : 1);
  m.beat += dt * mix(0.55, 1.5, held(m.heart / 2.6)) * hush;
  return m;
}
