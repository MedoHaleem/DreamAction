import { type Attack, type BossOwn, type BossPlan, daze, hasPiece, type Piece, piecesLeft } from "../boss";
import { footing } from "../ground";
import { rowOf } from "../hits";
import { face, gapTo } from "../minds";
import { CARS } from "../places/train-plan";
import {
  ahead, blow, chance, clamp, flatGap, type Foe, type FoeTune, headingTo, hurt, layZone, leadOn, lob, passes, PLAIN, smooth, type Spot, turnTo, throwBolt, type Volume, type World,
} from "../world";

/**
 * Form 2 of The Stoker ("The Uncoupled Engine"): 4.1 m bipedal piston-revenant torn loose from its iron boiler shell.
 * Fast on 12-spoke locomotive driving-wheel legs, wielding an upright clinker-hook halberd (+x) and a chained spiked
 * coupling-head flail (-x), with an exposed glowing amber firebox core and two shootable brass collar governor orbs.
 */

export const UNCOUPLED_TIMES = {
  /** Form 1 staggering back toward the furnace mouth before Form 2 takes over. */
  breaks: { seconds: 2.0 },
  /** Form 2 quick emergence when fought outside a full cutscene (e.g. trial). */
  shows: 1.4,
  stagger: 3.0,
  death: 4.4,
  hookSweep: { seconds: 2.75, marks: 0.2, sweep: 0.95, ends: 1.25 },
  flailWhip: { seconds: 2.85, locks: 0.45, lands: 1.05 },
  pistonVault: { seconds: 3.15, jumps: 0.65, lands: 1.25 },
  cinderBarrage: { seconds: 3.1, salvos: [1.0, 1.55] as readonly [number, number] },
  railCharge: { seconds: 3.85, locks: 0.35, goes: 0.95, sticks: 1.95 },
  meltdownVent: { seconds: 3.45, bursts: 1.25, second: 1.65 },
  /** Brief overpressure daze when a brass collar governor orb shatters. */
  governorPop: 2.2,
} as const;

export const UNCOUPLED_REACH = {
  hook: { far: 4.9, sweep: [-1.85, 1.85] as readonly [number, number] },
  flail: { near: 2.6, far: 8.2, r: 1.75, ring: { r: 1.4, wide: 0.55, speed: 6.8, lasts: 0.55 } },
  vault: { near: 3.0, far: 9.5, r: 2.15, ring: { r: 1.6, wide: 0.6, speed: 8.2, lasts: 0.72 } },
  cinder: { r: 0.9, weight: 14 },
  charge: { half: 1.15, far: 10.0, front: 1.75 },
  nova: { baseR: 3.2, perGov: 0.7, ring: { r: 1.8, wide: 0.6, speed: 8.4, lasts: 0.9 } },
} as const;

/** Two shootable brass collar steam-governor orbs flanking the horned helmet. */
export const GOVERNORS = {
  "governor-left": { health: 160, gives: 0.35 },
  "governor-right": { health: 160, gives: 0.35 },
} as const satisfies Record<string, Piece>;
export type Governor = keyof typeof GOVERNORS;
export const GOVERNOR_AT: Readonly<Record<Governor, readonly [left: number, up: number, forth: number]>> = {
  "governor-left": [0.46, 3.33, 0.22],
  "governor-right": [-0.46, 3.33, 0.22],
};

export const UNCOUPLED_TUNE: FoeTune = {
  ...PLAIN,
  radius: 1.05,
  weakRadius: 0.48,
  faces: 1,
  health: 580,
  speed: 3.1,
  rise: UNCOUPLED_TIMES.shows,
  stagger: UNCOUPLED_TIMES.stagger,
  tall: 4.1,
  near: 9,
  heavy: true,
};

export interface UncoupledOwn extends BossOwn {
  side: 1 | -1;
  draws: boolean;
  /** Target landing coordinates locked for `pistonVault` or `flailWhip`. */
  leapFrom: Spot | null;
  leapTo: Spot | null;
}

type UncoupledFoe = Foe<UncoupledOwn>;

function seenFrom(foe: Foe, at: Spot, turned = 0): { forth: number; left: number } {
  const [dx, dz, way] = [at.x - foe.x, at.z - foe.z, foe.heading + turned];
  return { forth: dx * Math.sin(way) + dz * Math.cos(way), left: dx * Math.cos(way) - dz * Math.sin(way) };
}
const isLevel = (w: World, foe: Foe): boolean => Math.abs(w.hero.y - foe.y) < 1.8;

/** Halberd sweep angle across the horizontal cleave (`+x` creature-left across to `-x` creature-right). */
export function hookAngleAt(t: number): number {
  const { sweep, ends } = UNCOUPLED_TIMES.hookSweep;
  const k = Math.max(0, Math.min(1, (t - sweep) / (ends - sweep)));
  const [a, b] = UNCOUPLED_REACH.hook.sweep;
  // Sweeps from creature-left (+1.85) to creature-right (-1.85) with snappy mid-arc whip.
  return b + (a - b) * (k * k * (1.65 - 0.65 * k));
}

/** Forward charge velocity (m/s) during `railCharge`, integrating to `UNCOUPLED_REACH.charge.far`. */
export function chargeSpeedAt(t: number): number {
  const { goes, sticks } = UNCOUPLED_TIMES.railCharge;
  if (t < goes || t >= sticks) return 0;
  const span = sticks - goes;
  return (UNCOUPLED_REACH.charge.far / (span - 0.08)) * smooth(goes - 0.02, goes + 0.16, t);
}

/** Clamps a target landing spot onto valid tender/arena footing so the boss never leaps into the void. */
function safeLanding(w: World, foe: Foe, raw: Spot): Spot {
  // Prefer valid ground at the exact raw spot; otherwise step back toward the boss until footing holds.
  for (const k of [1, 0.85, 0.7, 0.5, 0.3, 0]) {
    const x = foe.x + (raw.x - foe.x) * k;
    const z = foe.z + (raw.z - foe.z) * k;
    const clampedX = w.level.name === "train" ? clamp(x, -3.2, 3.2) : x;
    const clampedZ = w.level.name === "train" ? clamp(z, CARS.tender[0] + 2.2, CARS.tender[1] - 2.0) : z;
    const under = footing(w, { x: clampedX, y: foe.y + 0.4, z: clampedZ }, 0.9);
    if (under) return { x: clampedX, y: under.y, z: clampedZ };
  }
  return { x: foe.x, y: foe.y, z: foe.z };
}

const hookSweep: Attack<UncoupledOwn> = {
  seconds: UNCOUPLED_TIMES.hookSweep.seconds,
  warn: UNCOUPLED_TIMES.hookSweep.sweep,
  far: 5.8,
  weight: 2.2,
  step(w, foe: UncoupledFoe, at, dt) {
    const { marks, sweep, ends } = UNCOUPLED_TIMES.hookSweep;
    if (at < 0.65) face(foe, headingTo(foe, w.hero), dt, 0.11);
    if (passes(at - dt, dt, marks)) {
      layZone(w, foe, ahead(foe, 1.5), { kind: "uncoupled-hook", r: UNCOUPLED_REACH.hook.far - 1.3, warn: sweep - marks, lasts: ends - sweep, damage: 0, tall: 1.5 });
    }
    if (passes(at - dt, dt, sweep + 0.04)) blow(w, foe, ahead(foe, 2.2, 0, 1.5));
    if (at < sweep || at - dt > ends || foe.struck || !isLevel(w, foe)) return;
    const way = turnTo(foe.heading, headingTo(foe, w.hero));
    const a0 = hookAngleAt(at);
    const a1 = hookAngleAt(at - dt);
    if (gapTo(w, foe) < UNCOUPLED_REACH.hook.far + 0.25 && way >= Math.min(a0, a1) - 0.14 && way <= Math.max(a0, a1) + 0.14) {
      foe.struck = hurt(w, 17, foe, 7);
    }
  },
};

const flailWhip: Attack<UncoupledOwn> = {
  seconds: UNCOUPLED_TIMES.flailWhip.seconds,
  warn: UNCOUPLED_TIMES.flailWhip.lands,
  near: 2.0,
  far: 10.5,
  weight: 1.8,
  step(w, foe: UncoupledFoe, at, dt) {
    const { locks, lands } = UNCOUPLED_TIMES.flailWhip;
    const { near, far, r, ring } = UNCOUPLED_REACH.flail;
    if (at < locks) face(foe, headingTo(foe, w.hero), dt, 0.14);
    if (passes(at - dt, dt, locks)) {
      const dist = clamp(gapTo(w, foe), near, far);
      const spot = safeLanding(w, foe, ahead(foe, dist, -0.35));
      foe.own.leapTo = spot;
      layZone(w, foe, spot, { kind: "uncoupled-flail", r, warn: lands - locks, lasts: 0.12, damage: 19, push: 7, tall: 1.8 });
    }
    if (!passes(at - dt, dt, lands)) return;
    const on = foe.own.leapTo ?? ahead(foe, 4.5);
    blow(w, foe, on);
    layZone(w, foe, on, { kind: "uncoupled-ring", r: ring.r + ring.wide, inner: ring.r, warn: 0, lasts: ring.lasts, grows: ring.speed, damage: 12, push: 4, tall: 0.55 });
  },
};

const pistonVault: Attack<UncoupledOwn> = {
  seconds: UNCOUPLED_TIMES.pistonVault.seconds,
  warn: UNCOUPLED_TIMES.pistonVault.lands,
  near: 4.0,
  far: 16.0,
  weight: 1.5,
  step(w, foe: UncoupledFoe, at, dt) {
    const { jumps, lands } = UNCOUPLED_TIMES.pistonVault;
    const { near, far, r, ring } = UNCOUPLED_REACH.vault;
    if (at < jumps) face(foe, headingTo(foe, w.hero), dt, 0.14);
    if (passes(at - dt, dt, jumps)) {
      const aim = leadOn(w, lands - jumps, 0.45);
      const way = headingTo(foe, aim);
      const dist = clamp(Math.hypot(aim.x - foe.x, aim.z - foe.z), near, far);
      const dest = safeLanding(w, foe, { x: foe.x + Math.sin(way) * dist, y: foe.y, z: foe.z + Math.cos(way) * dist });
      foe.own.leapFrom = { x: foe.x, y: foe.y, z: foe.z };
      foe.own.leapTo = dest;
      layZone(w, foe, dest, { kind: "uncoupled-vault", r, warn: lands - jumps, lasts: 0.14, damage: 21, push: 8, tall: 1.8 });
    }
    if (at >= jumps && at < lands && foe.own.leapFrom && foe.own.leapTo) {
      const air = lands - jumps;
      const dx = (foe.own.leapTo.x - foe.own.leapFrom.x) / air;
      const dz = (foe.own.leapTo.z - foe.own.leapFrom.z) / air;
      [foe.vx, foe.vz] = [dx, dz];
    }
    if (!passes(at - dt, dt, lands)) return;
    const on = foe.own.leapTo ?? { x: foe.x, y: foe.y, z: foe.z };
    blow(w, foe, on);
    layZone(w, foe, on, { kind: "uncoupled-ring", r: ring.r + ring.wide, inner: ring.r, warn: 0, lasts: ring.lasts, grows: ring.speed, damage: 13, push: 5, tall: 0.55 });
  },
};

const cinderBarrage: Attack<UncoupledOwn> = {
  seconds: UNCOUPLED_TIMES.cinderBarrage.seconds,
  warn: UNCOUPLED_TIMES.cinderBarrage.salvos[0],
  near: 4.5,
  weight: 1.5,
  step(w, foe: UncoupledFoe, at, dt) {
    if (at < UNCOUPLED_TIMES.cinderBarrage.salvos[1]) face(foe, headingTo(foe, w.hero), dt, 0.1);
    UNCOUPLED_TIMES.cinderBarrage.salvos.forEach((when, salvo) => {
      if (!passes(at - dt, dt, when)) return;
      const side = salvo === 0 ? 1 : -1;
      const from = ahead(foe, -0.3, side * 1.05, 3.85);
      blow(w, foe, from);
      const baseAngle = chance(w) * Math.PI * 2;
      for (let i = 0; i < 3; i++) {
        const flight = 0.85 + i * 0.1;
        const center = leadOn(w, flight, 0.65);
        const a = baseAngle + (i / 2) * Math.PI + salvo * 0.9;
        const spreadR = i === 0 ? 0.25 : 2.3 + chance(w) * 0.65;
        const to = { x: center.x + Math.sin(a) * spreadR, y: center.y, z: center.z + Math.cos(a) * spreadR };
        const under = footing(w, to, 0.6);
        throwBolt(w, foe, from, lob(from, { ...to, y: to.y + 0.1 }, flight, UNCOUPLED_REACH.cinder.weight), {
          kind: "uncoupled-cinder", damage: 12, r: 0.24, weight: UNCOUPLED_REACH.cinder.weight, lasts: flight + 0.35,
        });
        if (under) {
          layZone(w, foe, { ...to, y: under.y }, { kind: "uncoupled-slag", r: UNCOUPLED_REACH.cinder.r, warn: flight, lasts: 3.0, damage: 7, every: 0.9, tall: 0.6 });
        }
      }
    });
  },
};

const railCharge: Attack<UncoupledOwn> = {
  seconds: UNCOUPLED_TIMES.railCharge.seconds,
  warn: UNCOUPLED_TIMES.railCharge.goes,
  near: 5.0,
  weight: 1.6,
  step(w, foe: UncoupledFoe, at, dt) {
    const { locks, goes, sticks } = UNCOUPLED_TIMES.railCharge;
    const { half, far, front } = UNCOUPLED_REACH.charge;
    if (at < locks) face(foe, headingTo(foe, w.hero), dt, 0.16);
    if (passes(at - dt, dt, locks)) {
      layZone(w, foe, ahead(foe, (far + front + 0.8) / 2), { kind: "uncoupled-charge", hw: half, hd: (far + front - 0.8) / 2, turn: foe.heading, warn: sticks - locks, lasts: 0.04, damage: 0 });
    }
    if (at >= goes && at < sticks) {
      const speed = chargeSpeedAt(at);
      [foe.vx, foe.vz] = [Math.sin(foe.heading) * speed, Math.cos(foe.heading) * speed];
      const { forth, left } = seenFrom(foe, w.hero);
      if (!foe.struck && isLevel(w, foe) && Math.abs(left) < half + 0.2 && forth > 0.2 && forth < front + 0.35) {
        foe.struck = hurt(w, 19, ahead(foe, 0, Math.sign(-left || 1) * 0.8), 9);
      }
      const blocked = (at > goes + 0.22 && foe.pace.ahead < speed * 0.38) || (at > goes + 0.08 && !footing(w, ahead(foe, front + 0.4), 0.7));
      if (blocked) foe.at = sticks - dt * 0.5;
    }
    if (passes(at - dt, dt, sticks)) blow(w, foe, ahead(foe, front));
  },
};

const meltdownVent: Attack<UncoupledOwn> = {
  seconds: UNCOUPLED_TIMES.meltdownVent.seconds,
  warn: UNCOUPLED_TIMES.meltdownVent.bursts,
  from: 1,
  far: 11,
  weight: 2.3,
  step(w, foe: UncoupledFoe, at, dt) {
    const { bursts, second } = UNCOUPLED_TIMES.meltdownVent;
    const { baseR, perGov, ring } = UNCOUPLED_REACH.nova;
    const govs = piecesLeft(foe);
    const blastR = baseR + perGov * govs;
    if (at < 0.3) face(foe, headingTo(foe, w.hero), dt, 0.09);
    if (passes(at - dt, dt, 0.2)) {
      layZone(w, foe, { x: foe.x, y: foe.y, z: foe.z }, { kind: "uncoupled-nova", r: blastR, warn: bursts - 0.2, lasts: 0.14, damage: 20, push: 9, tall: 2.2 });
    }
    if (passes(at - dt, dt, bursts)) {
      blow(w, foe, { x: foe.x, y: foe.y + 2.6, z: foe.z });
      layZone(w, foe, { x: foe.x, y: foe.y, z: foe.z }, { kind: "uncoupled-ring", r: ring.r + ring.wide, inner: ring.r, warn: 0, lasts: ring.lasts, grows: ring.speed, damage: 13, push: 5, tall: 0.55 });
    }
    // If both brass governor orbs are still intact, a second pressure shockwave pulses out right after!
    if (govs >= 2 && passes(at - dt, dt, second)) {
      layZone(w, foe, { x: foe.x, y: foe.y, z: foe.z }, { kind: "uncoupled-ring", r: ring.r + ring.wide, inner: ring.r, warn: 0, lasts: ring.lasts * 0.88, grows: ring.speed * 0.92, damage: 12, push: 4, tall: 0.55 });
    }
  },
};

export const UNCOUPLED_ATTACKS = {
  hookSweep,
  flailWhip,
  pistonVault,
  cinderBarrage,
  railCharge,
  meltdownVent,
} as const;

export const uncoupledPlan: BossPlan<UncoupledOwn> = {
  attacks: UNCOUPLED_ATTACKS,
  keeps: 3.4,
  pause: [0.7, 0.48],
  falters: 420,
  hide: 0.15,
  turns: 0.08,
  pieces: GOVERNORS,
  snaps(w, foe) {
    // Shattering a brass collar governor orb triggers a crisp steam-vent daze.
    if (foe.mood !== "stagger") return daze(w, foe, UNCOUPLED_TIMES.governorPop);
    if (foe.own.dazed === null) foe.t = Math.min(foe.t, 0.45);
    else foe.own.dazed = foe.t + UNCOUPLED_TIMES.governorPop;
  },
};

/** Form 1's breaking transition while `isBetween(foe)`: lurches backward toward the roaring furnace mouth. */
export function stokerBreaks(w: World, foe: Foe<BossOwn>, dt: number): void {
  if (!w.level.beats.some(({ turns }) => turns)) return;
  const furnaceZ = CARS.tender[1] - 1.4;
  const dx = -foe.x;
  const dz = furnaceZ - foe.z;
  const gap = Math.hypot(dx, dz);
  if (gap > 0.35 && foe.t > 0.2) {
    const speed = Math.min(gap / Math.max(0.25, UNCOUPLED_TIMES.breaks.seconds - foe.t), 7.5);
    [foe.vx, foe.vz] = [(dx / gap) * speed, (dz / gap) * speed];
  }
  face(foe, Math.PI, dt, 0.08);
}

/** Hit volumes for Form 2 ("The Uncoupled Engine"): tall bipedal body + exposed amber firebox core + active governor orbs. */
export function uncoupledVolumes(foe: UncoupledFoe, w: World): Volume[] {
  const [weakUp, weakOut, low, high, ...thirds] = rowOf(w, foe);
  const tall = Math.max(1.2, high - low);
  const list: Volume[] = [
    { ...ahead(foe, thirds[0]!, 0, low + tall * 0.22), r: 0.58 },
    { ...ahead(foe, thirds[1]! - 0.16, 0, low + tall * 0.46), r: 0.58 },
    { ...ahead(foe, thirds[1]! - 0.22, 0, low + tall * 0.67), r: 0.56 },
    { ...ahead(foe, thirds[2]!, 0.78, low + tall * 0.72), r: 0.40 },
    { ...ahead(foe, thirds[2]!, -0.78, low + tall * 0.72), r: 0.40 },
    { ...ahead(foe, thirds[2]!, 0, low + tall * 0.87), r: 0.42 },
  ];
  const facing = Math.abs(turnTo(foe.heading, headingTo(foe, w.hero)));
  // Exposed amber firebox core sits cleanly proud in front of the rear spine/ribcage sphere so straight-on shots always crit!
  if (facing < 1.95 || flatGap(foe, w.hero) < 0.15) {
    list.push({ ...ahead(foe, Math.max(0.32, weakOut + 0.18), 0, weakUp), r: UNCOUPLED_TUNE.weakRadius, weak: true });
  }
  // Two shootable brass collar governor orbs on top of the yoke
  for (const [piece, [left, up, forth]] of Object.entries(GOVERNOR_AT) as [Governor, readonly [number, number, number]][]) {
    if (hasPiece(foe, piece)) {
      list.push({ ...ahead(foe, forth, left, up), r: 0.24, weak: true, piece });
    }
  }
  return list;
}
