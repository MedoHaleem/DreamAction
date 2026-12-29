import type { Spell } from "./cards";
import { SWITCH, type Weapon, type WeaponName, WEAPONS } from "./weapons";

/**
 * The banisher as every fight knows him, the arena's as well as a level's: what he is told, how he runs, dives and loads, and where he
 * looks. Where he stands and whom he meets is told by the fight he is in. Headings and the yaw run from +z towards +x; a positive pitch looks down.
 */

export type V3 = readonly [number, number, number];

export const STEP = 1 / 60;

/** Metres, seconds and points. */
export const HERO = { radius: 0.32, health: 100, run: 4.8, sprint: 6.8, aimed: 2.6, quick: 0.05, sprintQuick: 0.09, safe: 0.6 } as const;

// ---------- What he is ----------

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
  /** He began it in the last moment before a blow: it drains nothing (levels only, `src/levels/perfect.ts`). */
  perfect?: boolean;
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

// ---------- Where he looks ----------

/** How far a shot goes, and how far before him his barrel still counts. */
export const GUN = { ...WEAPONS.lamplighter, range: 60, muzzleReach: 7 } as const;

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

// ---------- Dodge and dive ----------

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

/** 0 before `a`, 1 after `b`, and gently from one to the other. */
export const smooth = (a: number, b: number, v: number): number => {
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
  if (t < DIVE.launch) return DIVE.speed * (0.55 + 0.45 * smooth(0, DIVE.launch, t));
  if (t < DIVE.air) return DIVE.speed * (1 - 0.3 * ((t - DIVE.launch) / (DIVE.air - DIVE.launch)));
  const k = (t - DIVE.air) / (DIVE.slide - DIVE.air);
  return DIVE.speed * 0.7 * (1 - k) * (1 - k);
}

/** 0..1 body posture height factor for lowering camera & muzzle (1 = standing, ~0.1 = prone on floor). */
export function divePostureHeight(diving: DiveState | null | undefined): number {
  if (!diving) return 1;
  const { t } = diving;
  if (t < DIVE.launch) return 1 - 0.28 * smooth(0, DIVE.launch, t);
  if (t < DIVE.air) return 0.72 - 0.42 * smooth(DIVE.launch, DIVE.air, t);
  if (t < DIVE.slide) return 0.3 - 0.2 * smooth(DIVE.air, DIVE.slide, t);
  if (t < DIVE.prone) return 0.1;
  const uRec = Math.max(0, Math.min(1, (t - DIVE.prone) / (DIVE.total - DIVE.prone)));
  return 0.1 + 0.22 * smooth(0, 0.36, uRec) + 0.68 * smooth(0.3, 0.94, uRec);
}

/** Bullet-time time-scale for a dive: `DIVE.pace` (0.40) through `launch`/`air`/`slide` when `slowMo` is active, easing smoothly back to 1 during `prone`/`recover`; returns `1` for non-slow-mo dives. */
export function divePaceOf(diving: DiveState | null | undefined): number {
  if (!diving || !diving.slowMo) return 1;
  const { t } = diving;
  if (t >= DIVE.total) return 1;
  const enter = smooth(0, 0.06, t);
  const leave = 1 - smooth(DIVE.slide, DIVE.total - 0.12, t);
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
    if (!diving.slowMo || diving.perfect) return;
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
/** A dodge is a dive: how long it takes him, how long nothing hurts him in it, and how long until the next. */
export const DODGE = { lasts: DIVE.total, safe: DIVE.safe, wait: DIVE.wait } as const;

/** Begins a dive if he asks for one and may. */
export function dives(hero: Hero, orders: Orders): DiveState | null {
  if (!(orders.dodge || orders.dive) || hero.diving || hero.dodgeWait !== 0) return null;
  const { dx, dz, step } = diveDirection(orders.ahead, orders.right, hero.yaw);
  hero.diving = { t: 0, dx, dz, step, launchYaw: hero.yaw, y: 0, phase: "launch", slowMo: hero.diveBar >= DIVE_BAR.cost - 1e-9, drained: 0 };
  hero.dodging = 0;
  hero.step = step === "forward" ? "back" : step;
  [hero.dx, hero.dz] = [dx, dz];
  hero.reloading = 0;
  hero.sprinting = false;
  return hero.diving;
}
/** One step of his dive: how fast he goes, and how high he is. `grounded` is false where the floor has ended beneath him. Answers the dive in the step in which he lands. */
export function diveOn(hero: Hero, diving: DiveState, grounded = true): DiveState | null {
  const before = diving.phase;
  const t = (diving.t += STEP);
  diving.phase = divePhase(t);
  diving.y = grounded ? diveHeight(t) : 0;
  const speed = diveSpeed(t - STEP / 2);
  [hero.vx, hero.vz] = [diving.dx * speed, diving.dz * speed];
  hero.dodging = t;
  const lands = before !== "slide" && diving.phase === "slide" && grounded;
  stepDiveBar(hero);
  if (t >= DIVE.total) [hero.diving, hero.dodging, hero.dodgeWait] = [null, null, DODGE.wait];
  return lands ? diving : null;
}

// ---------- On his feet ----------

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

/** One step on his feet: he comes to the speed he is told to have. `slowed` is the share of it that he can reach; in the air there is little to push against. */
export function runs(hero: Hero, { ahead, right }: Orders, slowed = 1, inAir = false): void {
  stepDiveBar(hero);
  const [sin, cos] = [Math.sin(hero.yaw), Math.cos(hero.yaw)];
  const size = Math.hypot(ahead, right);
  const [forth, side] = size > 1e-6 ? [ahead / size, right / size] : [0, 0];
  const top = hero.aiming ? HERO.aimed : hero.sprinting ? HERO.sprint : HERO.run;
  const speed = Math.min(1, size) * top * slowed;
  const quick = inAir ? 0.25 : hero.sprinting && Math.hypot(hero.vx, hero.vz) < speed ? HERO.sprintQuick : HERO.quick;
  hero.vx = near(hero.vx, (sin * forth - cos * side) * speed, quick);
  hero.vz = near(hero.vz, (cos * forth + sin * side) * speed, quick);
}

// ---------- His weapon ----------

/** Takes another weapon in hand; what he was loading stays unloaded. */
export function takes(hero: Hero, next: WeaponName | null | undefined): boolean {
  if (!next || next === hero.weapon) return false;
  hero.rounds[hero.weapon] = hero.shots;
  [hero.weapon, hero.shots] = [next, hero.rounds[next]];
  [hero.reloading, hero.cool, hero.drawing] = [0, 0, SWITCH];
  return true;
}
/** One step of loading, so many times as fast; true as the weapon is loaded. */
export function loads(hero: Hero, gun: Weapon, faster = 1): boolean {
  if (hero.reloading <= 0) return false;
  hero.reloading = Math.max(0, hero.reloading - STEP * faster);
  if (hero.reloading > 0) return false;
  hero.shots = gun.shots;
  return true;
}
/** What his finger does in this step. It begins to load by itself; a shot is only taken from the weapon, and the fight has to fire it. */
export function trigger(hero: Hero, orders: Orders, gun: Weapon): { loads: boolean; fires: boolean } {
  if (hero.drawing > 0) return { loads: false, fires: false };
  const asks = orders.fire && hero.cool <= 0;
  // One with a single shot is loaded again as soon as the last one is out.
  const wants = (orders.reload && hero.shots < gun.shots) || (gun.shots === 1 && hero.shots === 0 && hero.cool === 0) || (asks && hero.shots === 0);
  const begins = wants && !hero.diving && hero.reloading === 0;
  if (begins) {
    hero.reloading = gun.reload;
    hero.sprinting = false;
  }
  if (!asks || hero.reloading > 0 || hero.shots === 0) return { loads: begins, fires: false };
  hero.shots--;
  return { loads: begins, fires: true };
}
