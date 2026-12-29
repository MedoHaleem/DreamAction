import { fell } from "../blows";
import { drawIn, FETCHES, flatGap, headingTo, hurt, isLeftBy, type Orders, passes } from "../world";
import { BAR, barAt, CLOUD, cloudAt, cloudComes, HIGH, KNOT, SPOOL } from "./midnight-above-plan";
import { isOn, type Midnight, say, stepTarget, type Target } from "./midnight-own";
import { P } from "./midnight-way";

/** The rules at the end of the third turn: the cloud, the crosses and the last string. Where they are is in `midnight-above-plan.ts`. */

export interface AboveOwn {
  /** Seconds since the cloud began to come down, for which he has stood on it, and since it went up; null before. */
  comes: number;
  boards: number;
  rises: number | null;
  /** What stands for the knot above each of those who hang on one. */
  knots: Map<number, Target>;
  /** Seconds since the reel last pulled. */
  reel: number;
  /** The same for the bar on the last string. */
  holds: number;
  lowers: number | null;
}
export const aboveOwn = (part: number): AboveOwn => ({ comes: 0, boards: 0, rises: part > P.wings ? 99 : null, knots: new Map(), reel: 0, holds: 0, lowers: part > P.crosses ? 99 : null });

function stepCloud(w: Midnight, dt: number): void {
  const { hero, movers, own: { above } } = w;
  if (above.rises === null) {
    if (!isOn(w, "b-cloud")) return;
    if (above.comes === 0) say(w, "cloud-comes", CLOUD.way[0]);
    above.comes += dt;
    if (above.comes < CLOUD.comes + 0.1) return void Object.assign(movers.cloud!.now, cloudComes(above.comes));
    above.boards = hero.on?.mover === "cloud" ? above.boards + dt : 0;
    if (above.boards < CLOUD.waits) return;
    above.rises = 0;
    say(w, "cloud-rises", CLOUD.way[0]);
  }
  const left = isLeftBy(w, ["cloud"], cloudAt(0), cloudAt(CLOUD.seconds));
  if (above.rises > CLOUD.seconds && !(left && isOn(w, "b-cloud"))) return;
  if (left) {
    // It has gone without him: it comes back, and waits.
    above.rises = Math.min(above.rises, CLOUD.seconds) - dt * FETCHES;
    Object.assign(movers.cloud!.now, cloudAt(Math.max(0, above.rises)));
    if (above.rises <= 0) [above.rises, above.boards] = [null, 0];
    return;
  }
  above.rises += dt;
  Object.assign(movers.cloud!.now, cloudAt(above.rises));
}

/** Whoever hangs up here falls into the night as soon as his knot is shot through. */
function stepKnots(w: Midnight): void {
  const { knots } = w.own.above;
  const on = isOn(w, "b-knots");
  if (!on && knots.size === 0) return;
  for (const [id, target] of [...knots]) {
    if (w.foes.some((foe) => foe.id === id)) continue;
    stepTarget(w, target, false, CLOUD.way[0], { kind: "knot", ...KNOT });
    knots.delete(id);
  }
  for (const foe of w.foes.filter(({ beat }) => beat === "b-knots")) {
    const { target, shot } = stepTarget(w, knots.get(foe.id) ?? null, on && foe.mood !== "rise", { x: foe.x, y: foe.y + KNOT.up, z: foe.z }, { kind: "knot", r: KNOT.r, health: KNOT.health });
    knots.set(foe.id, target);
    if (!shot) continue;
    knots.delete(foe.id);
    say(w, "knot-cut", { x: foe.x, y: foe.y + 1, z: foe.z });
    fell(w, foe, false, "shot");
  }
}

function stepSpool(w: Midnight, dt: number): void {
  const { hero, movers, own: { above } } = w;
  if (!isOn(w, "b-spool")) return;
  movers.spool!.now.turn += SPOOL.turns * dt;
  const was = above.reel;
  above.reel = (above.reel + dt) % SPOOL.every;
  const pulls = SPOOL.every - SPOOL.pulls;
  if (passes(was, dt, pulls - SPOOL.warn)) say(w, "reel-clicks", { x: SPOOL.x, y: HIGH + 2, z: SPOOL.z });
  if (passes(was, dt, pulls)) say(w, "reel-pulls", { x: SPOOL.x, y: HIGH + 2, z: SPOOL.z });
  if (above.reel < pulls) return;
  if (hero.on?.mover === "spool") {
    drawIn(w, SPOOL, SPOOL.speed);
    if (flatGap(hero, SPOOL) < SPOOL.drum + SPOOL.reach && hurt(w, SPOOL.damage, SPOOL, 7)) say(w, "reel-hits", hero);
  }
  for (const foe of w.foes) {
    if (foe.on?.mover !== "spool" || flatGap(foe, SPOOL) < SPOOL.drum + 1) continue;
    const way = headingTo(foe, SPOOL);
    [foe.kx, foe.kz] = [Math.sin(way) * SPOOL.speed * 0.8, Math.cos(way) * SPOOL.speed * 0.8];
  }
}

function stepBar(w: Midnight, dt: number): void {
  const { hero, movers, own: { above } } = w;
  if (above.lowers === null) {
    above.holds = hero.on?.mover === "bar" && isOn(w, "b-last-string") ? above.holds + dt : 0;
    if (above.holds < BAR.waits) return;
    above.lowers = 0;
    say(w, "string-lowers", movers.bar!.now);
  }
  const left = isLeftBy(w, ["bar"], barAt(0), barAt(BAR.seconds));
  if (above.lowers > BAR.seconds && !(left && isOn(w, "b-last-string"))) return;
  if (left) {
    // It has gone without him: it comes back, and waits.
    above.lowers = Math.min(above.lowers, BAR.seconds) - dt * FETCHES;
    Object.assign(movers.bar!.now, barAt(Math.max(0, above.lowers)));
    if (above.lowers <= 0) [above.lowers, above.holds] = [null, 0];
    return;
  }
  if (passes(above.lowers, dt, BAR.seconds)) say(w, "string-lands", movers.bar!.now);
  above.lowers += dt;
  Object.assign(movers.bar!.now, barAt(above.lowers));
}

export function stepAbove(w: Midnight, dt: number): void {
  if (w.part < P.wings) return;
  stepCloud(w, dt);
  stepKnots(w);
  stepSpool(w, dt);
  stepBar(w, dt);
}

/** For the machine that plays: it waits in the middle of whatever carries it. Null when it needs no help. */
export function abovePilot(w: Midnight, draft: Orders, to: (at: { x: number; z: number }) => Partial<Orders>): Orders | null {
  const { hero, movers, own: { above } } = w;
  const still = { ahead: 0, right: 0, dodge: false };
  // One of the wings stands straight between the middle of the stage and the cloud.
  if (isOn(w, "b-cloud") && above.rises === null && hero.z < -126) return { ...draft, ...to({ x: hero.x < 6 ? 2.8 : 9.4, z: -125.4 }) };
  if (isOn(w, "b-cloud") && (above.rises ?? 0) < CLOUD.seconds) return { ...draft, ...still, ...(flatGap(hero, movers.cloud!.now) > 0.8 && to(movers.cloud!.now)) };
  if (isOn(w, "b-last-string") && hero.on?.mover === "bar" && (above.lowers ?? 0) < BAR.seconds) return { ...draft, ...still, ...(flatGap(hero, movers.bar!.now) > 0.8 && to(movers.bar!.now)) };
  return null;
}
