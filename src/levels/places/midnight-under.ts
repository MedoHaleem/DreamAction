import { clamp, FETCHES, flatGap, floorAt, headingTo, hurt, isLeftBy, layZone, leadOn, type Orders, passes, type Spot } from "../world";
import { isOn, type Midnight, say, shine, stepTarget, strikeFoes, type Target } from "./midnight-own";
import {
  BALL, CANNON, cannonAt, CELLAR, DEEP, FLATS, flatAt, FOLLOWS, RAMP, SANDBAG, SCENE, SHIP, TRAP, trapAt, TROUGHS, WAVE, waveAt, WAVES,
} from "./midnight-under-plan";
import { P } from "./midnight-way";

/** The rules of the third turn, as far as the cloud: below the stage and behind it. Where everything stands is in `midnight-under-plan.ts`. */

export interface UnderOwn {
  /** Seconds for which he has stood on the trap, and since it gave way; null before. */
  boards: number;
  sinks: number | null;
  /** What stands for the fuse, seconds since the cannon was fired, and where it looked then. */
  fuse: Target;
  loaded: number;
  fired: number;
  /** Seconds of thunder, and until the next sandbag falls. */
  thunder: number;
  bags: number;
  /** Seconds since the first scene stood. */
  scene: number;
  /** Where the limelight is that goes after him; null while it is out. And what he had lost when it last looked. */
  light: { x: number; z: number } | null;
  lost: number;
}
export const underOwn = (part: number): UnderOwn => ({
  boards: 0, sinks: part > P.dominoes ? 99 : null, fuse: null, loaded: CANNON.loads - 1.2, fired: 0, thunder: 0, bags: 0.6, scene: 0, light: null, lost: 0,
});

function stepTrap(w: Midnight, dt: number): void {
  const { hero, movers, own: { under } } = w;
  if (under.sinks === null) {
    under.boards = hero.on?.mover === "trap" && isOn(w, "b-trap") ? under.boards + dt : 0;
    if (under.boards < TRAP.waits) return;
    under.sinks = 0;
    say(w, "trap-gives", { ...TRAP, y: 0 });
  }
  const left = isLeftBy(w, ["trap"], trapAt(0), trapAt(TRAP.seconds));
  if (under.sinks > TRAP.seconds && !(left && isOn(w, "b-trap"))) return;
  if (left) {
    // It has gone without him: it comes back, and waits.
    under.sinks = Math.min(under.sinks, TRAP.seconds) - dt * FETCHES;
    Object.assign(movers.trap!.now, trapAt(Math.max(0, under.sinks)));
    if (under.sinks <= 0) [under.sinks, under.boards] = [null, 0];
    return;
  }
  if (passes(under.sinks, dt, TRAP.seconds)) say(w, "trap-lands", { ...TRAP, y: DEEP });
  under.sinks += dt;
  Object.assign(movers.trap!.now, trapAt(under.sinks));
}

/** The rollers never stand still. Whoever is not in the gap of a row is swept along with it. */
function stepWaves(w: Midnight): void {
  WAVES.forEach(({ z }, i) => {
    const { now } = w.movers[`wave-${i}`]!;
    const was = now.x;
    Object.assign(now, waveAt(i, w.dream));
    const way = Math.sign(now.x - was);
    const swept = (at: Spot, r: number): boolean => at.y < DEEP + 1 && Math.abs(at.z - z) < WAVE.thick + r + 0.08 && Math.abs(at.x - now.x) > WAVE.half - r;
    if (swept(w.hero, 0.32)) w.hero.kx = way * WAVE.throws * 0.6;
    for (const foe of w.foes) if (foe.on && swept(foe, 0.45)) foe.kx = way * WAVE.throws;
  });
}

export const FUSE: Spot = { x: CANNON.x, y: SHIP.y + CANNON.fuse.up, z: CANNON.z };
function stepCannon(w: Midnight, dt: number): void {
  const { hero, own: { under } } = w;
  under.loaded += dt;
  const { target, shot } = stepTarget(w, under.fuse, isOn(w, "b-cannon") && under.loaded >= CANNON.loads, FUSE, { kind: "fuse", r: CANNON.fuse.r, health: CANNON.fuse.health });
  under.fuse = target;
  if (!shot) return;
  [under.loaded, under.fired] = [0, cannonAt(w.dream)];
  const [sin, cos] = [Math.sin(under.fired), Math.cos(under.fired)];
  const met = ({ x, y, z }: Spot, r: number): boolean => {
    const [dx, dz] = [x - CANNON.x, z - CANNON.z];
    const along = dx * sin + dz * cos;
    return Math.abs(y - SHIP.y) < 2 && along > 0 && along < CANNON.reach && Math.abs(dx * cos - dz * sin) < CANNON.half + r;
  };
  const push = { x: sin * CANNON.push, z: cos * CANNON.push };
  say(w, "cannon-fires", FUSE);
  strikeFoes(w, (foe) => met(foe, 0.4), CANNON.foes, push, "cannon-hits", 0);
  if (met(hero, 0.1) && hurt(w, CANNON.damage, CANNON)) [hero.kx, hero.kz] = [push.x, push.z];
}

function stepThunder(w: Midnight, dt: number): void {
  const { own: { under } } = w;
  if (isOn(w, "b-thunder")) {
    for (const { z, way, at } of TROUGHS) {
      const since = under.thunder - at;
      const next = since < 0 ? at : at + Math.ceil(since / BALL.period) * BALL.period;
      if (!passes(under.thunder, dt, next === 0 ? 1e-6 : next)) continue;
      const long = CELLAR.hw * 2 - 1.6;
      const from = { x: CELLAR.x - way * (long / 2), y: DEEP, z };
      layZone(w, null, { x: CELLAR.x, y: DEEP, z }, { kind: "trough", warn: BALL.warn, lasts: long / BALL.pace, damage: 0, hw: long / 2, hd: BALL.r });
      layZone(w, null, from, { kind: "ball", warn: BALL.warn, lasts: long / BALL.pace, damage: BALL.damage, r: BALL.r, vx: way * BALL.pace, push: BALL.push, tall: 1.6 });
      say(w, "thunder-rumbles", from);
    }
    under.thunder += dt;
  }
  for (const zone of w.zones) {
    if (zone.kind !== "ball" || zone.t < zone.warn) continue;
    strikeFoes(w, (foe) => Math.abs(foe.y - DEEP) < 1.4 && flatGap(foe, zone) < BALL.r + 0.45, BALL.foes, { x: Math.sign(zone.vx!) * BALL.push, z: 0 }, "ball-hits");
  }
}

/** Sandbags fall where he will be, and only on the ramp. */
function stepSandbags(w: Midnight, dt: number): void {
  const { hero, own: { under } } = w;
  if (!isOn(w, "b-sandbags") || hero.on?.tag !== "ramp") return;
  if ((under.bags -= dt) > 0) return;
  under.bags = SANDBAG.every;
  const on = leadOn(w, SANDBAG.warn, 0.85);
  const at = { x: clamp(on.x, RAMP.x - RAMP.hd + 1, RAMP.x + RAMP.hd - 1), y: 0, z: clamp(on.z, RAMP.z - RAMP.hw + 0.4, RAMP.z + RAMP.hw - 0.4) };
  at.y = floorAt(w, { ...at, y: hero.y + 2.5 }, 0.6);
  layZone(w, null, at, { kind: "sandbag", warn: SANDBAG.warn, lasts: 0.15, damage: SANDBAG.damage, r: SANDBAG.r, push: 4 });
  say(w, "sandbag-slips", at);
}

function stepScene(w: Midnight, dt: number): void {
  const { own: { under }, movers } = w;
  if (!isOn(w, "b-scene")) return;
  const next = (Math.floor(under.scene / SCENE.every) + 1) * SCENE.every;
  if (passes(under.scene, dt, next - SCENE.slides - SCENE.bell)) say(w, "scene-bell", { x: 16, y: 4, z: -149.6 });
  if (passes(under.scene, dt, next - SCENE.slides)) say(w, "scene-slides", { x: 16, y: 2, z: -149.6 });
  under.scene += dt;
  FLATS.forEach((_, i) => Object.assign(movers[`flat-${i}`]!.now, flatAt(i, under.scene)));
}

/** The limelight goes after him: whoever stands in it is struck harder, he too. */
function stepBenefit(w: Midnight, dt: number): void {
  const { hero, own: { under } } = w;
  if (!isOn(w, "b-benefit")) {
    if (under.light) shine(w, null, 0);
    under.light = null;
    return;
  }
  under.light ??= { x: hero.x - 7, z: hero.z - 2 };
  const { light } = under;
  const gap = flatGap(light, hero);
  const way = headingTo(light, hero);
  const go = Math.min(gap, FOLLOWS.pace * dt);
  [light.x, light.z] = [light.x + Math.sin(way) * go, light.z + Math.cos(way) * go];
  shine(w, light, FOLLOWS.r);
  const more = (w.lostHealth - under.lost) * (FOLLOWS.him - 1);
  if (more > 0 && gap < FOLLOWS.r && hero.health > 0) {
    hero.health = Math.max(0, hero.health - more);
    w.lostHealth += more;
  }
  under.lost = w.lostHealth;
}

export function stepUnder(w: Midnight, dt: number): void {
  if (w.part < P.dominoes || w.part > P.wings) return;
  if (w.part <= P.sea) {
    stepTrap(w, dt);
    stepWaves(w);
    stepCannon(w, dt);
  }
  stepThunder(w, dt);
  stepSandbags(w, dt);
  stepScene(w, dt);
  if (!isOn(w, "b-benefit")) w.own.under.lost = w.lostHealth;
  stepBenefit(w, dt);
}

/** For the machine that plays: gaps, troughs and boards that a person sees. Null when it needs no help. */
export function underPilot(w: Midnight, draft: Orders, to: (at: { x: number; z: number }) => Partial<Orders>): Orders | null {
  const { hero, own: { under } } = w;
  const still = { ahead: 0, right: 0, dodge: false };
  if (hero.on?.mover === "trap" && isOn(w, "b-trap") && (under.sinks ?? 0) < TRAP.seconds) return { ...draft, ...still, ...(flatGap(hero, TRAP) > 0.8 && to(TRAP)) };
  // Through the gap of the next row, once it is before it.
  if (isOn(w, "b-waves") && hero.y < DEEP + 0.6) {
    const i = WAVES.findIndex(({ z }) => z < hero.z + 0.5);
    if (i >= 0) {
      const { z } = WAVES[i]!;
      const soon = waveAt(i, w.dream + 0.35).x;
      const before = hero.z - z;
      if (before < 1.6 && Math.abs(hero.x - soon) < 0.7) return { ...draft, ...to({ x: soon, z: z - 1.4 }) };
      return { ...draft, ...to({ x: soon, z: z + 1.2 }) };
    }
  }
  // Out of a trough that rumbles.
  const lane = w.zones.find((zone) => zone.kind === "trough" && Math.abs(hero.z - zone.z) < BALL.r + 0.6);
  if (lane && !hero.diving) return { ...draft, ...to({ x: hero.x, z: lane.z + (hero.z >= lane.z ? 2.4 : -2.4) }) };
  return null;
}
