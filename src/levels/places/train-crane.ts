import { type Floor, hurt, layZone, passes, type Pose, type Spot, type Wall } from "../world";
import { fell } from "../blows";
import { outOf } from "../ground";
import { amber, batterIn, floor, isIn, own, running, type Train } from "./train-kit";
import { BRIDGES, CRANE, FIRST, FRONT, HOLES, MASTS, TANKS, TWIN, VALVES } from "./train-line";
import { mastAt } from "./train-twin";
import { HATCHES, ROOF } from "./train-plan";

/** Over the burning roof, across the crane, along the tanks; and the hatches of first class, seen from below. */

const X = TWIN.x;
const is = { id: "front" } as const;
const { jib, cab } = CRANE;
const [holeFrom, holeTo] = HOLES.x;
const DEEP = HOLES.half - HOLES.step;
export const CRANE_FLOORS: readonly Floor[] = [
  { shape: "ring", x: X, z: CRANE.z, r0: 0, r1: CRANE.r, y: CRANE.y, ...is, tag: "turntable" },
  floor(X, 214.1, 218.3, 1.2, { ...is, y: CRANE.y, rise: ROOF - CRANE.y, tag: "stairs" }),
  // Each hole goes down by steps from three sides; in the middle a bridge passes over his head.
  ...HOLES.z.flatMap((z) => [
    ...[-1, 1].map((s) => floor((holeFrom + holeTo) / 2, z + (s < 0 ? -HOLES.half : DEEP), z + (s < 0 ? -DEEP : HOLES.half), (holeTo - holeFrom) / 2, { ...is, y: ROOF - HOLES.step, tag: "hole" })),
    floor(holeTo - HOLES.step / 2, z - DEEP, z + DEEP, HOLES.step / 2, { ...is, y: ROOF - HOLES.step, tag: "hole" }), floor((holeFrom + holeTo - HOLES.step) / 2, z - DEEP, z + DEEP, (holeTo - holeFrom - HOLES.step) / 2, { ...is, y: ROOF - HOLES.deep, tag: "hole" }),
  ]),
  // In the crane's own metres: the jib runs along its +z.
  { shape: "box", x: 0, z: (jib.from + jib.to) / 2, hw: jib.half, hd: (jib.to - jib.from) / 2, y: 0, rise: -jib.drop, id: "jib", mover: "crane", tag: "jib" },
];
export const CRANE_WALLS: readonly Wall[] = [{ shape: "post", x: cab.x, z: cab.z, r: cab.r, low: CRANE.y, high: CRANE.y + cab.high, ...is, tag: "cab" }];
export const craneAt = (turn: number): Pose => ({ x: X, y: CRANE.y, z: CRANE.z, turn });

// ---------- First class, from below ----------

/** Once nobody comes down any more, a ramp does, and he may go up. Whoever stands under it is pushed out first. */
export function lowers(w: Train): void {
  const { hero } = w;
  if (!w.off.has("roof ramp") || w.beats.frombelow!.done === null) return;
  const { z, half } = FIRST.ramp;
  if (hero.y < 1 && Math.abs(hero.x) < half + 0.6 && hero.z > z[0] - 0.4 && w.beats.gap!.begun === null) {
    hero.kz = -6;
    return;
  }
  w.off.delete("roof ramp");
  w.off.add("roof piece");
  own(w, "ramp", { x: 0, y: 1.5, z: z[0] + 2 }, 1.4);
}
/** One second before somebody comes down through a hatch the moon shines in through it. */
export const SHAFT = { warns: 1.1 } as const;
export function shafts(w: Train, dt: number): void {
  const { own: o } = w;
  const t = running(w, "frombelow");
  o.shafts = o.shafts.map((one) => (one === null ? null : one + dt));
  if (t === null) return;
  const hatch = ({ x, z }: { x: number; z: number }): number => HATCHES.findIndex((at) => Math.hypot(at.x - x, at.z - z) < 0.6);
  for (const one of w.beats.frombelow!.queue) {
    const i = hatch(one);
    if (i < 0 || !passes(t - dt, dt, Math.max(0.02, (one.after ?? 0) - SHAFT.warns))) continue;
    o.shafts[i] = 0;
    own(w, "hatch opens", { x: one.x, y: 3.3, z: one.z }, 1.3);
  }
  // They drop from the hatch, and do not grow out of the carpet.
  for (const foe of w.foes) if (foe.beat === "frombelow" && foe.mood === "rise" && foe.t <= dt * 1.5 && hatch(foe) >= 0) [foe.y, foe.on, foe.vy] = [2.9, null, 0];
}

// ---------- The low bridges ----------

const inHole = (at: Spot): boolean => at.y < ROOF - HOLES.step - 0.2;
export function bridges(w: Train, dt: number): void {
  const { own: o, hero } = w;
  const t = running(w, "bridges");
  if (t === null) {
    o.bridge = null;
    return;
  }
  const { first, every, warns, damage } = BRIDGES;
  if (t >= first && (t - first) % every < dt) {
    o.bridge = warns;
    layZone(w, null, { x: X, y: ROOF, z: (FRONT.leaning[0] + FRONT.leaning[1]) / 2 }, { kind: "bridge", warn: warns, lasts: 0.2, damage: 0, hw: 4, hd: 11 });
    own(w, "high signal", { x: X, y: ROOF + 1.4, z: hero.z + 6 });
  }
  if (o.bridge === null) return;
  o.bridge -= dt;
  if (o.bridge > 0) return;
  o.bridge = null;
  own(w, "bridge passes", { x: X, y: ROOF + 1.4, z: hero.z }, 1.4);
  if (hero.y > ROOF - 1.5 && hero.z > FRONT.leaning[0] && hero.z < FRONT.leaning[1] && hero.x < X + 4.2 && !inHole(hero) && hurt(w, damage, { x: hero.x, y: hero.y + 1.4, z: hero.z + 1 }, 7)) own(w, "arm hits", hero);
}

// ---------- The crane ----------

const turnAt = (t: number): number => {
  const { turns, lasts, begins, ends } = CRANE;
  const each = (ends - begins) / turns.length;
  return begins + turns.reduce((sum, from) => sum + each * Math.max(0, Math.min(1, (t - from) / lasts)) ** 2, 0);
};
/** It comes round by four jerks. What balances the jib goes round behind it, over whoever stands there. */
export function crane(w: Train, dt: number): void {
  const t = running(w, "turntable");
  if (t === null) return;
  const { now } = w.movers.crane!;
  now.turn = turnAt(t);
  const { turns, warns, lasts, weight, damage, hits, holds } = CRANE;
  const each = (CRANE.ends - CRANE.begins) / turns.length;
  turns.forEach((from, i) => {
    const middle = CRANE.begins + each * (i + 0.5) + Math.PI;
    const at = { x: X + Math.sin(middle) * weight.r, y: CRANE.y, z: CRANE.z + Math.cos(middle) * weight.r };
    if (passes(t - dt, dt, from - warns)) {
      layZone(w, null, at, { kind: "counterweight", warn: warns, lasts, damage, hw: weight.hw, hd: weight.hd, turn: middle, push: 7 });
      own(w, "crane creaks", at, 1.4);
    }
    if (!passes(t - dt, dt, from + lasts * 0.5)) return;
    own(w, "crane turns", at, 1.5);
    batterIn(w, { x: at.x, z: at.z, hw: weight.hw, hd: weight.hd, low: CRANE.y, high: CRANE.y + 2.5 }, hits, [Math.sin(middle), 0, Math.cos(middle)]);
  });
  if (t < holds || w.flags.has("crane-round")) return;
  w.flags.add("crane-round");
  own(w, "pin held", outOf(now, { x: 0, y: 0, z: jib.to }));
  w.beats.turntable!.queue.length = 0;
  for (const foe of w.foes.filter(({ beat }) => beat === "turntable")) fell(w, foe, false, "away");
}
/** Masts between the trains strike the jib, one after the other: here he himself is what sticks out. */
export function masts(w: Train): void {
  const { hero } = w;
  if (running(w, "jib") === null) return;
  const left = mastAt(w, CRANE.z);
  const box = { x: TWIN.masts, z: CRANE.z, hw: MASTS.half, hd: jib.half, low: 3, high: 8 };
  const warns = 1.3;
  if (left <= warns && !w.zones.some(({ kind }) => kind === "mast")) {
    layZone(w, null, { x: TWIN.masts, y: 4.4, z: CRANE.z }, { kind: "mast", warn: left, lasts: 0.15, damage: 0, hw: MASTS.half, hd: jib.half, tall: 2 });
    own(w, "signal", { x: TWIN.masts, y: 6, z: CRANE.z });
  }
  if (left > 1 / 40) return;
  own(w, "arm hits", { x: TWIN.masts, y: 5, z: CRANE.z }, 0.7);
  if (isIn(hero, 0.25, 1.7, box)) hurt(w, 18, { x: hero.x, y: hero.y + 1, z: hero.z + 1 }, 4);
}

// ---------- The tanks ----------

export function valves(w: Train, dt: number): void {
  const { own: o } = w;
  const on = running(w, "valves") !== null;
  const { at, y, health, half, warns, lasts, back, damage, hits } = VALVES;
  at.forEach(([x, z], i) => {
    const since = o.valves[i];
    if (since === null || since === undefined) {
      if (!amber(w, `valve ${i}`, on ? { x, y, z } : null, dt, { health })) return;
      o.valves[i] = 0;
      own(w, "steam", { x, y, z }, 1.4);
      layZone(w, null, { x: 0, y: ROOF, z }, { kind: "steam", warn: warns, lasts, damage, every: 0.7, hw: TANKS.half, hd: half, tall: 2.2, push: 3 });
      return;
    }
    o.valves[i] = since + dt;
    for (const when of [0, 0.5, 1, 1.5]) if (passes(since, dt, warns + when)) batterIn(w, { x: 0, z, hw: TANKS.half, hd: half, low: ROOF, high: ROOF + 2.2 }, hits, [-Math.sign(x), 0, 0]);
    if (since > back) o.valves[i] = null;
  });
}
