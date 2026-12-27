import { castRay, into, isThere, outOf } from "../ground";
import { fell } from "../blows";
import { kindOf } from "../bars";
import { FALLEN, shovesHim, WHEN } from "../foes/leviathan";
import { clamp, hurt, isSafe, layZone, near, passes, type Pose, smooth, type Spot, type Wall, type WallBox, type World } from "../world";
import { ARCH, baredOf } from "./bridge-bed";
import { type BridgeOwn, CARS, HUB, isOpen, LAMPS, PART, say, SPAN, WATER, WAVES } from "./bridge-plan";
import { TOWER } from "./bridge-way";

/** The river of the Storm Bridge: waves over the deck, the swinging span that they push, and what swims beside him. */

const isCar = (wall: Wall): wall is WallBox => wall.tag === "car";

/** Whether a car stands between a place and the side from which the waves come. */
export function isSheltered(w: World, at: Spot): boolean {
  const { far, what } = castRay(w, [at.x, at.y + 0.7, at.z], [1, 0, 0], WAVES.lee + 0.4, { floors: false });
  return what !== null && "tag" in what && what.tag === "car" && far < WAVES.lee + 0.3;
}
/** Where one can stand behind the cars. */
export const lees = (): Spot[] => CARS.map(({ x, z, hw }) => ({ x: x - hw - 0.95, y: 0, z })).filter(({ x }) => x > -4.5);

/** Marks the deck that the wave will cross, and leaves out what lies behind a car. */
function warnOf(w: World<BridgeOwn>): void {
  const { from, to, half, lee } = WAVES;
  const cars = w.walls.filter(isCar).filter((car) => isThere(w, car));
  const rows = [from, to, ...cars.flatMap(({ z, hd }) => [z - hd, z + hd])].filter((z) => z >= from && z <= to).sort((a, b) => a - b);
  rows.slice(1).forEach((z1, i) => {
    const z0 = rows[i]!;
    if (z1 - z0 < 0.2) return;
    const lay = (x0: number, x1: number): void => {
      if (x1 - x0 < 0.2) return;
      layZone(w, null, { x: (x0 + x1) / 2, y: 0, z: (z0 + z1) / 2 }, { kind: "wave", hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, warn: WAVES.draws, lasts: WAVES.crosses, damage: 0 });
    };
    // From the left to the right, from one car's shelter to the next.
    let x = half;
    for (const car of cars.filter((one) => Math.abs(one.z - (z0 + z1) / 2) < one.hd).sort((a, b) => b.x - a.x)) {
      lay(car.x + car.hw, x);
      x = Math.min(x, car.x - car.hw - lee);
    }
    lay(-half, x);
  });
}

export function moveWaves(w: World<BridgeOwn>, dt: number): void {
  const { own, hero } = w;
  const { wave } = own;
  // Before it comes over the deck it only breaks against the rail: whoever looks has seen it by then.
  if (isOpen(w, "one-walks")) {
    own.swell += dt;
    if (own.swell >= WAVES.every) {
      own.swell = 0;
      say(w, "swell", { x: WAVES.half, y: 0, z: hero.z + 4 });
    }
  }
  if (isOpen(w, "waves") || wave.phase !== "calm") {
    // With nobody left between the cars the river does not keep him waiting.
    wave.t += dt * (wave.phase === "calm" && w.foes.length === 0 && wave.struck > 0 ? 2 : 1);
    if (wave.phase === "calm" && wave.t >= WAVES.every - WAVES.draws - WAVES.crosses) {
      Object.assign(wave, { phase: "draw", t: 0 });
      warnOf(w);
      say(w, "wave-draw", { x: WAVES.half + 1, y: WATER, z: hero.z });
    } else if (wave.phase === "draw" && wave.t >= WAVES.draws) {
      Object.assign(wave, { phase: "cross", t: 0, front: WAVES.half });
      say(w, "wave-strike", { x: WAVES.half, y: 0, z: hero.z });
    } else if (wave.phase === "cross") {
      const was = wave.front;
      wave.front = WAVES.half * (1 - (2 * wave.t) / WAVES.crosses);
      const meets = (at: Spot): boolean => at.x <= was && at.x > wave.front && at.z > WAVES.from && at.z < WAVES.to && Math.abs(at.y) < 1.5 && !isSheltered(w, at);
      if (meets(hero) && !isSafe(hero) && hurt(w, WAVES.damage, { x: hero.x + 1, z: hero.z })) {
        own.carried = WAVES.carries;
        say(w, "wave-hit", hero);
      }
      for (const foe of w.foes) if (!kindOf(foe).tune.rooted && !kindOf(foe).tune.heavy && foe.mood !== "rise" && meets(foe)) own.swept.set(foe.id, WAVES.carries);
      if (wave.t >= WAVES.crosses) Object.assign(wave, { phase: "calm", t: 0, struck: wave.struck + 1 });
    }
  }
  if (own.carried > 0) {
    own.carried -= dt;
    if (hero.dodging === null) [hero.kx, hero.kz, hero.slowed] = [-WAVES.metres / WAVES.carries, 0, 0.25];
  }
  for (const [id, left] of own.swept) {
    const foe = w.foes.find((one) => one.id === id);
    if (!foe || left <= 0) {
      own.swept.delete(id);
      continue;
    }
    own.swept.set(id, left - dt);
    [foe.kx, foe.kz] = [-WAVES.metres / WAVES.carries - 2, 0];
    if (foe.x > -4.2) continue;
    say(w, "swept", foe);
    fell(w, foe, false, "away");
  }
}

/** The middle span: every wave that strikes its far end turns it by a fifth of the way. */
export function moveSpan(w: World<BridgeOwn>, dt: number): void {
  const { span } = w.own;
  if (!isOpen(w, "turns")) return;
  const pose = w.movers.span!.now;
  const end = outOf(pose, { x: 0, y: 0, z: SPAN.half });
  const alone = w.beats.turns!.queue.length === 0 && !w.foes.some(({ beat }) => beat === "turns");
  if (moveSweep(w, dt)) return;
  const was = span.t;
  // With nobody left on it the river makes haste: 3.5 times, and a little less as long as somebody is still to come.
  span.t += dt * (span.moves || w.foes.some(({ beat }) => beat === "turns") ? 1 : alone ? 3.5 : span.struck > 0 ? 2.2 : 1);
  if (span.moves) {
    const step = SPAN.turn / SPAN.waves;
    pose.turn = step * (span.struck - 1 + smooth(0, SPAN.eases, span.t));
    if (span.t < SPAN.eases) return;
    span.moves = false;
    if (span.struck < SPAN.waves) return;
    pose.turn = SPAN.turn;
    say(w, "span-met", end);
    // The bank stops the bridge at once, and nothing that lives on it.
    for (const foe of [...w.foes]) {
      if (foe.beat !== "turns") continue;
      say(w, "swept", foe);
      fell(w, foe, false, "away");
    }
    w.beats.turns!.queue.length = 0;
    w.flags.add("span-met");
    return;
  }
  const strikes = span.struck === 0 ? SPAN.first : SPAN.every;
  const draws = strikes - SPAN.draws;
  if (was < draws && span.t >= draws) say(w, "span-draw", end);
  if (span.t < strikes) return;
  Object.assign(span, { t: 0, moves: true, struck: span.struck + 1 });
  // The last one comes aboard with the fourth blow, or with the next one once nobody is left.
  if (span.struck === 4 || (span.struck > 1 && !w.foes.some(({ beat }) => beat === "turns") && w.beats.turns!.queue.length === 1)) w.beats.turns!.queue = w.beats.turns!.queue.map((one) => ({ ...one, after: 0 }));
  say(w, "span-struck", end);
}

/** Between the third blow and the fourth its tail comes over the span, where he stands. The river waits for that long. */
const SWEEP = { after: 3, damage: 14, wide: 4.6 } as const;
function moveSweep(w: World<BridgeOwn>, dt: number): boolean {
  const { own, hero } = w;
  const { locks, falls, sinks, gone } = WHEN.coil;
  if (!own.sweep) {
    if (own.sweeps > 0 || own.span.moves || own.span.struck !== SWEEP.after || own.span.t < 0.7 || own.span.t > 2 || !hero.on || hero.leap) return false;
    own.sweeps = 1;
    own.sweep = { x: hero.x, y: 0, z: hero.z, turn: 0, t: 0 };
  }
  const { sweep } = own;
  const was = sweep.t;
  sweep.t += dt;
  const pose = w.movers.span!.now;
  if (was < locks) {
    // Straight across the span, wherever that points, and not over its ends.
    const { z } = into(pose, hero);
    Object.assign(sweep, outOf(pose, { x: 0, y: 0, z: clamp(z, -9, 9) }), { turn: pose.turn });
    if (was === 0) say(w, "span-sweep", sweep);
    if (sweep.t >= locks) layZone(w, null, sweep, { kind: "sweep", hw: SWEEP.wide, hd: FALLEN.hd, turn: sweep.turn, warn: falls - locks, lasts: sinks - falls + 0.15, damage: SWEEP.damage, push: 4, tall: FALLEN.tall });
  }
  if (was < falls && sweep.t >= falls) say(w, "span-swept", sweep);
  if (sweep.t >= falls && sweep.t < sinks) shovesHim(w, sweep, 0, dt);
  if (sweep.t >= gone) own.sweep = null;
  return true;
}

// ---------- What goes along beside him ----------

const DEEP = WATER - 5;
/** Brings a coil to a place, `up` from 0 to 1 out of the water. To be somewhere else it dives first. */
function coilTo(pose: Pose, x: number, z: number, turn: number, up: number, dt: number): void {
  const jumps = Math.hypot(pose.x - x, pose.z - z) > 4;
  if (jumps && pose.y < DEEP + 0.3) Object.assign(pose, { x, z, turn });
  else if (!jumps) Object.assign(pose, { x, z, turn });
  pose.y = near(pose.y, DEEP + (WATER - DEEP) * (jumps ? 0 : clamp(up, 0, 1)), jumps ? 0.12 : 0.18, dt);
}
const breathes = (t: number, every: number, late = 0): number => smooth(-0.35, 0.6, Math.sin(((t - late) / every) * Math.PI * 2));

export function moveSerpent(w: World<BridgeOwn>, dt: number): void {
  const { own, hero, dream: t } = w;
  const [one, two, three, head] = [w.movers["coil-1"]!.now, w.movers["coil-2"]!.now, w.movers["coil-3"]!.now, w.movers.head!.now];
  const headTo = (x: number, y: number, z: number, turn: number, half = 0.2): void => {
    const jumps = Math.hypot(head.x - x, head.z - z) > 4;
    if (!jumps || head.y < WATER - 7.5) Object.assign(head, { x, z, turn });
    head.y = near(head.y, jumps ? WATER - 8 : y, half, dt);
  };
  switch (w.part) {
    case PART.promenade: {
      const was = own.swims;
      // It comes from the town's quay, soon overtakes him, and takes the light away before him.
      if (was < 46 && (was > 2 || hero.z > -4)) own.swims += clamp((hero.z + 26 - was) * 1.3, 1.2, 10.5) * dt;
      for (const [i, { x, z }] of LAMPS.entries()) {
        if (own.lampsOut > i || z > own.swims) continue;
        own.lampsOut = i + 1;
        say(w, "lamp-out", { x, y: 3.6, z });
      }
      const dives = own.swims > 44 || own.swims < 2.1 ? 0 : 1;
      headTo(-10.5, WATER - (dives ? 2.6 : 8), own.swims + 4, 0.25);
      [one, two, three].forEach((coil, i) => {
        const z = own.swims - 2 - i * 5;
        coilTo(coil, -9.5 - i * 0.4, z, 0, z < 1 ? 0 : dives * breathes(t, 3.4, i * 0.8), dt);
      });
      return;
    }
    case PART.cars: {
      // It is what strikes the water: the coil rises while the river draws back, and falls as the wave comes.
      const { phase, t: at } = own.wave;
      const up = phase === "draw" ? smooth(0, WAVES.draws * 0.8, at) : 0;
      coilTo(one, 10.5, clamp(hero.z + 3, 40, 70), 0, isOpen(w, "waves") ? up : 0, dt);
      coilTo(two, -15, 52, 0.2, breathes(t, 7), dt);
      coilTo(three, -14, 66, -0.2, breathes(t, 7, 2.4), dt);
      headTo(-16, WATER - 8, 60, 0.6);
      return;
    }
    case PART.barges: {
      // Over the stern of the third barge, as one leans on a table; the rest of it goes round them.
      const { leans, gone } = own.barges;
      coilTo(one, 24, 41.1, Math.PI / 2, leans === null || gone !== null ? 0 : smooth(0.1, 1.6, leans), dt);
      coilTo(two, 36, 58, 0.3, breathes(t, 7), dt);
      coilTo(three, 11.5, 47, -0.2, breathes(t, 7, 2.6), dt);
      headTo(36, WATER - 8, 66, 0.4);
      return;
    }
    case PART.graveyard:
      coilTo(one, 64, 8, 0.3, breathes(t, 8), dt);
      coilTo(two, 62, 14, 0.2, breathes(t, 8, 3), dt);
      coilTo(three, 40, 32, 1.2, breathes(t, 9, 5), dt);
      headTo(64, WATER - 8, 20, 0);
      return;
    case PART.bed: {
      // One of them is the gate he goes under; the others lie further out, where the river has gone.
      coilTo(one, 71, 12, 0.1, 0.4 + 0.3 * breathes(t, 8), dt);
      Object.assign(two, { x: ARCH.x, z: ARCH.z, turn: ARCH.turn, y: near(two.y, WATER - 2.6 + 2.6 * baredOf(own.bed), 0.12, dt) });
      coilTo(three, 72, 27, -0.1, 0.4 + 0.3 * breathes(t, 8, 4), dt);
      headTo(70, WATER - 8, 20, 0);
      return;
    }
    case PART.tower:
    case PART.gallery: {
      // What of it is not on the tower lies about the rock.
      [one, two, three].forEach((coil, i) => {
        const way = 0.6 + i * 1.25;
        coilTo(coil, TOWER.x + 13 * Math.sin(way), TOWER.z + 13 * Math.cos(way), way + Math.PI / 2, 0.45 + 0.35 * breathes(t, 7, i * 2.2), dt);
      });
      headTo(62, WATER - 8, 60, 0);
      return;
    }
    case PART.girders:
      coilTo(one, 20, 60 - ((t * 1.4) % 24), 0, breathes(t, 6), dt);
      coilTo(two, 9.5, 66, 0.2, breathes(t, 8, 2), dt);
      coilTo(three, -11, 60, 0, breathes(t, 8, 4), dt);
      headTo(-12, WATER - 8, 70, 0);
      return;
    case PART.gap: {
      coilTo(one, 8.5, 80, 0.4, breathes(t, 6), dt);
      coilTo(two, -9, 84, -0.3, own.bite === null ? breathes(t, 6, 2) : 1, dt);
      coilTo(three, -13, 98, 0, breathes(t, 8, 1), dt);
      const { bite } = own;
      if (bite === null || bite > BITE.warns + 1.9) headTo(-6.4, WATER - 8, 93.4, 2.2, 0.3);
      else headTo(-6.4, WATER + 1.2, 93.4, 2.2, 0.22);
      return;
    }
    case PART.span: {
      const { span } = own;
      if (isOpen(w, "turns")) {
        // On the side that the far end comes from: it pushes.
        const pose = w.movers.span!.now;
        const at = outOf(pose, { x: -7.4, y: 0, z: 9.5 });
        const strikes = span.struck === 0 ? SPAN.first : SPAN.every;
        coilTo(one, at.x, at.z, pose.turn, span.moves ? 0 : smooth(strikes - SPAN.draws, strikes - 0.25, span.t), dt);
      } else {
        // Past the window of the hut, close enough to darken it.
        const passes = clamp(own.hut / HUTS.passes, 0, 1);
        coilTo(one, 11.5 + 11.5 * passes, HUB.z + 7.6, Math.PI / 2, smooth(0, 0.14, passes) * smooth(1, 0.86, passes), dt);
      }
      const goes = (t * 1.1) % 26;
      coilTo(two, 34 + goes, 141, Math.PI / 2, breathes(t, 6.5, 1.5), dt);
      coilTo(three, 28 + goes, 142, Math.PI / 2, breathes(t, 6.5, 3), dt);
      headTo(40 + goes, WATER - (w.beats.turns!.done === null ? 8 : 2.2), 140, Math.PI / 2, 0.5);
      return;
    }
    case PART.tram:
    case PART.wheels:
      // The river stands high, and it goes to and fro over the drowned road.
      coilTo(one, 38, HUB.z - 15, Math.PI / 2, breathes(t, 7), dt);
      coilTo(two, 34 + ((t * 1.2) % 22), HUB.z + 3, Math.PI / 2, hero.y > -2 ? breathes(t, 6, 2) : 0, dt);
      coilTo(three, 29 + ((t * 1.2) % 22), HUB.z + 4, Math.PI / 2, hero.y > -2 ? breathes(t, 6, 3.4) : 0, dt);
      headTo(60, WATER - 8, 132, 0);
      return;
    case PART.sunken:
      coilTo(one, 38, HUB.z - 15, Math.PI / 2, 0.55 + 0.45 * breathes(t, 6), dt);
      coilTo(two, 31, HUB.z + 9, Math.PI / 2, breathes(t, 7, 2), dt);
      coilTo(three, 47, HUB.z + 9.6, Math.PI / 2, 0.4 + 0.6 * breathes(t, 8, 4), dt);
      headTo(60, WATER - 8, 132, 0);
      return;
    case PART.gate: {
      // Once it has let go of the landing all of it is under him, and then in the dock.
      const there = own.dock.t === null ? 1 : 0;
      coilTo(one, 71, HUB.z - 11, Math.PI / 2, there * breathes(t, 9), dt);
      coilTo(two, 75, HUB.z + 11.5, Math.PI / 2, there * breathes(t, 9, 3), dt);
      coilTo(three, 99, HUB.z - 9, 0.5, there * breathes(t, 9, 6), dt);
      headTo(99, WATER - 8, HUB.z, 0);
    }
  }
}

// ---------- The keeper's hut ----------

/** Seconds until its far door opens, and those in which a coil goes by outside. */
const HUTS = { opens: 4.8, passes: 4.2 } as const;
/** Nothing happens here but weather: it keeps him for as long as it takes to look round. */
export function moveHut(w: World<BridgeOwn>, dt: number): void {
  const { own, hero } = w;
  if (own.hut === 0 && (hero.x < 14.2 || !isOpen(w, "quiet"))) return;
  if (own.hut === 0) say(w, "hut-coil", { x: 14, y: WATER, z: HUB.z + 7.6 });
  const was = own.hut;
  own.hut += dt;
  if (!passes(was, dt, HUTS.opens)) return;
  w.off.add("hut-door");
  say(w, "hut-door", { x: 19.5, y: 0, z: HUB.z });
}

// ---------- The torn deck ----------

/** Seconds from its rising to its bite, and until another girder bobs up when he still has to cross. */
export const BITE = { warns: 1.9, back: 3 } as const;
export function moveGap(w: World<BridgeOwn>, dt: number, across: number): void {
  const { own, hero } = w;
  const { tip } = own;
  const on = hero.on === tip.floor;
  const far = on ? clamp((hero.z - tip.floor.z) / tip.floor.hd, -1, 1) : 0;
  // Its middle rests on a pier: whichever end he stands on goes down.
  tip.tilt = on ? clamp(tip.tilt - far * 2.6 * dt, -1.1, 1.1) : near(tip.tilt, 0.5, 0.5, dt);
  Object.assign(tip.floor, { y: tip.rest - tip.tilt, rise: tip.tilt * 2 });
  if (own.bite === null) {
    tip.held = on ? tip.held + dt : tip.held;
    if (on && (far > -0.95 || tip.held > 0.5)) {
      own.bite = 0;
      say(w, "head-up", { x: -6.4, y: WATER, z: 93.4 });
      layZone(w, null, { x: tip.floor.x, y: tip.rest - 0.7, z: tip.floor.z }, { kind: "bite", hw: tip.floor.hw, hd: tip.floor.hd, warn: BITE.warns, lasts: 0.12, damage: 6, tall: 2.4 });
    }
    return;
  }
  const was = own.bite;
  own.bite += dt;
  // The zone hurts whoever is still there; a moment later there is no girder.
  if (passes(was, dt, BITE.warns + 0.1)) {
    w.off.add("tip");
    say(w, "girder-bitten", { x: tip.floor.x, y: tip.rest, z: tip.floor.z });
  }
  if (w.off.has("tip") && own.bite > BITE.warns + BITE.back && w.s < across && !hero.leap && hero.on) {
    w.off.delete("tip");
    tip.tilt = 0.5;
    say(w, "girder-back", { x: tip.floor.x, y: tip.rest, z: tip.floor.z });
  }
}
