import { kindOf } from "../bars";
import { clamp, flatGap, headingTo, isClear, type Orders, pathAt, type Spot, STEP, turnTo } from "../world";
import { BARGES, BOLTS, PIVOTS, RISE, TABLES } from "./opera-below";
import { WINCH } from "./opera-below-play";
import { SCENES, SHIP, WAVES } from "./opera-beyond";
import { crestsAt } from "./opera-beyond-play";
import { PLATE } from "./opera-above";
import { DANCE, HOUSE, round, S, TARGETS, THUNDER } from "./opera-plan";
import { ballAt } from "./opera-thunder";
import { isDone, isLit, isOn, isShot, type Opera } from "./opera-tools";

/** How the machine that plays the opera goes about whatever is not simply walking on and shooting: by what anybody could see. */

/** It looks at a place, as fast as it can turn, and shoots once it does. */
export function aimed(w: Opera, draft: Orders, at: Spot): Orders {
  const { hero } = w;
  const far = Math.hypot(at.x - hero.x, at.z - hero.z);
  const [yaw, pitch] = [headingTo(hero, at), Math.atan2(hero.y + 1.65 - at.y, far)];
  const turned = turnTo(hero.yaw, yaw);
  const [now, up] = [hero.yaw + clamp(turned, -5.5 * STEP, 5.5 * STEP), hero.pitch + clamp(pitch - hero.pitch, -3.5 * STEP, 3.5 * STEP)];
  // It goes on walking the way it meant to.
  const way = draft.yaw + Math.atan2(-draft.right, draft.ahead);
  return {
    ...draft, yaw: now, pitch: up, eye: [hero.x - Math.sin(now) * Math.cos(up) * 2.6, hero.y + 1.65 + Math.sin(up) * 2.6, hero.z - Math.cos(now) * Math.cos(up) * 2.6],
    ...((draft.ahead || draft.right) && { ahead: Math.cos(way - now), right: -Math.sin(way - now) }), fire: Math.hypot(turnTo(now, yaw), up - pitch) < 0.03,
  };
}
const threatened = (w: Opera, draft: Orders): boolean => draft.dodge === true || w.zones.some((zone) => zone.damage > 0 && flatGap(zone, w.hero) < (zone.r ?? 3) + 0.6);
/** It walks somewhere, whatever it looks at; a dodge or a danger underfoot comes first. */
function walks(w: Opera, draft: Orders, to: { x: number; z: number }): Orders {
  if (threatened(w, draft)) return draft;
  // Close enough: it stands.
  if (flatGap(w.hero, to) < 0.25) return { ...draft, ahead: 0, right: 0 };
  const d = headingTo(w.hero, to) - draft.yaw;
  return { ...draft, ahead: Math.cos(d), right: -Math.sin(d), aim: false };
}
const stands = (draft: Orders): Orders => ({ ...draft, ahead: 0, right: 0 });

/** With only one another's backs to a piece of scenery neither of the two would ever see the other: it goes around the nearer end. */
function aroundScenes(w: Opera, draft: Orders): Orders {
  const { hero } = w;
  const next = [...w.foes].sort((a, b) => flatGap(a, hero) - flatGap(b, hero))[0];
  // From the Ear-Horn scenery is cover; but not for ever, with nobody else left and it waiting on the other side.
  const waits = next?.who === "earhorn" && (w.foes.length > 1 || next.mood !== "chase" || next.t < 4);
  if (!next || waits || isClear(w, [hero.x, hero.y + 1.5, hero.z], [next.x, next.y + 0.8, next.z])) return draft;
  const ends = SCENES.flatMap(({ x, z, hw, turn }) => [-1, 1].map((side) => ({ x: x + side * Math.cos(turn) * (hw + 0.9), z: z - side * Math.sin(turn) * (hw + 0.9) })));
  const free = ends.filter((end) => isClear(w, [hero.x, hero.y + 0.8, hero.z], [end.x, hero.y + 0.8, end.z]) && flatGap(end, hero) > 0.4);
  const best = free.sort((a, b) => flatGap(a, hero) + flatGap(a, next) - flatGap(b, hero) - flatGap(b, next))[0];
  return best ? walks(w, draft, best) : draft;
}

export function goesFor(w: Opera, draft: Orders): Orders {
  if (w.s > S.door - 10 && w.s < S.caught + 1 && !isDone(w, "crown")) return below(w, draft);
  if (isOn(w, "listener")) return aroundScenes(w, draft);
  if (w.s > S.sea - 3 && w.s < S.store) return sea(w, draft);
  // Out of the room under the ceiling through its one opening, however near the stair behind the wall is.
  if (w.hero.on?.tag === "overhead" && !w.foes.length && isDone(w, "last-lamps")) return walks(w, draft, round(DANCE, 16.6, 352, 9));
  // A lamp that keeps to its place behind the others: it goes and looks for it.
  if (isOn(w, "last-lamps") || isOn(w, "limelight")) {
    // Fled down the golden stair, with everybody else still above: up again.
    if (w.hero.y < 7 && !w.foes.some((foe) => foe.who !== "lustre" && foe.y < 7)) return walks(w, draft, pathAt(w.level, w.s + 1.4));
    // Nor does it stay behind a pillar from which it sees the last of them only now and then: nearer, until nothing stands between.
    const range = w.foes.length < 2 && isOn(w, "last-lamps") ? 9 : 14;
    const seen = w.foes.some((foe) => flatGap(foe, w.hero) < range && isClear(w, [w.hero.x, w.hero.y + 1.5, w.hero.z], [foe.x, foe.y + 0.8, foe.z]));
    const next = [...w.foes].sort((a, b) => flatGap(a, w.hero) - flatGap(b, w.hero))[0];
    if (!seen && next) return walks(w, draft, next);
  }
  if (w.s > S.flies) return above(w, draft);
  const { hero } = w;
  const close = w.foes.some((foe) => flatGap(foe, hero) < 3.4 && kindOf(foe).tune.health > 0);
  const breast: [number, number, number] = [hero.x, hero.y + 1.5, hero.z];
  for (const beat of ["mask", "pipes"] as const) {
    if (!isOn(w, beat) || !w.own.goals.targets[beat]) continue;
    const left = TARGETS[beat].at.filter((_, i) => "bolt" in w.own.goals.targets[beat]![i]!);
    const next = left[0];
    if (!next) return draft;
    if (isClear(w, breast, [next.x, next.y, next.z]) && flatGap(next, hero) < 10) return close ? draft : aimed(w, draft, next);
    return walks(w, draft, next.from);
  }
  const knot = w.bolts.find(({ kind }) => kind === "knot");
  if (knot && (isOn(w, "tempo") || isOn(w, "fortissimo")) && flatGap(knot, hero) > 2.5 && isClear(w, breast, [knot.x, knot.y, knot.z])) return aimed(w, draft, knot);
  // It does not run into the strings of a harp that still stands in its way.
  const barred = w.foes.some((foe) => foe.who === "harp" && flatGap(foe, hero) < 9);
  if (isOn(w, "strings") && !barred) return walks(w, draft, pathAt(w.level, w.s + 2.5));
  if (isOn(w, "unmasked") && Math.hypot(hero.x, hero.z - 405) > 8.2) return walks(w, draft, { x: 0, z: 405 });
  return draft;
}

function below(w: Opera, draft: Orders): Orders {
  const { hero, own } = w;
  // While the great chandelier groans it waits where nothing breaks away.
  if (isOn(w, "gap")) return walks(w, draft, round(HOUSE, HOUSE.mid, 212, 6));
  // Fled down the stair of the pit, with everybody else still in the stalls: up again.
  if (isOn(w, "applause") && hero.y < -5 && !w.foes.some((foe) => foe.y < -5)) return walks(w, draft, pathAt(w.level, w.s + 1.4));
  // The last cover on the other side of a table: around the end of it, for neither of the two gets over.
  const cover = w.foes.length === 1 && isOn(w, "cold-supper") ? w.foes[0]! : null;
  const table = cover && TABLES.find(({ x, z, hw }) => (hero.z - z) * (cover.z - z) < 0 && Math.abs(hero.x - x) < hw + 0.7 && Math.abs(cover.x - x) < hw + 0.7);
  if (cover && table) {
    const x = table.x + (hero.x < table.x ? -1 : 1) * (table.hw + 1);
    return walks(w, draft, { x, z: Math.abs(hero.x - x) > 0.4 ? hero.z : cover.z });
  }
  if (w.foes.length) return draft;
  const close = pathAt(w.level, w.s + 1.4);
  // A mirror in the way: it waits a step before it until it turns.
  if (isOn(w, "quarter-turns") || (w.s > S.mirrors && w.s < S.prompt)) {
    for (const z of [275, 265]) {
      const ahead = hero.z - z;
      const { id } = PIVOTS.find((one) => one.z === z && one.x === -56)!;
      const shut = Math.abs(Math.sin(w.movers[id]!.now.turn)) < 0.98 || (own.below.ticks > 4.1 && !isDone(w, "on-three"));
      if (ahead > 0.6 && ahead < 4 && shut) return walks(w, draft, { x: -57.05, z: z + 2.7 });
    }
    return walks(w, draft, close);
  }
  for (const name of ["barge", "ferry"] as const) {
    if (hero.on?.mover !== name || own.below[name] === BARGES[name].seconds || (own.below[name] ?? 0) >= BARGES[name].seconds) continue;
    const deck = w.movers[name]!.now;
    const standing = walks(w, draft, name === "barge" ? deck : { x: deck.x, z: deck.z - 1.6 });
    const lock = w.bolts.find(({ id }) => own.below.locks.some((knot) => isLit(knot) && knot.bolt === id));
    return name === "ferry" && lock ? aimed(w, standing, lock) : standing;
  }
  if (isOn(w, "locks") && isLit(own.below.winch[0])) return aimed(w, stands(draft), WINCH);
  // The barge has gone without him, or has not come yet: nothing but to wait. That cannot happen, for it leaves with him alone.
  if (isOn(w, "crown")) {
    const bolt = own.below.bolts.findIndex(isLit);
    const mid = w.movers.crown!.now;
    if (own.below.rises !== null && own.below.rises < RISE.seconds) return walks(w, draft, { x: mid.x - 0.9, z: mid.z });
    if (own.below.rises !== null) return walks(w, draft, round(HOUSE, 26, 239, 6));
    if (bolt >= 0) {
      const at = BOLTS[bolt]!;
      const from = { x: mid.x + (at.x - mid.x) * 2.1, y: hero.y, z: mid.z + (at.z - mid.z) * 2.1 };
      // The mast stands between him and the bolt: past it, not against it.
      const way = headingTo(hero, from);
      if (flatGap(hero, mid) < 1.8 && Math.abs(turnTo(way, headingTo(hero, mid))) < 0.5) return walks(w, draft, { x: mid.x + Math.cos(way) * 1.3, z: mid.z - Math.sin(way) * 1.3 });
      // Nor so close past the mast that the shot is caught by it.
      const caught = flatGap(hero, mid) < flatGap(hero, at) && Math.abs(Math.sin(turnTo(headingTo(hero, at), headingTo(hero, mid)))) * flatGap(hero, mid) < 0.6;
      return !caught && isClear(w, [hero.x, hero.y + 1.5, hero.z], [at.x, at.y, at.z]) && flatGap(hero, at) < 7 ? aimed(w, stands(draft), at) : walks(w, draft, from);
    }
    return walks(w, draft, { x: mid.x - 0.9, z: mid.z });
  }
  if (own.below.bolts.every(isShot)) return walks(w, draft, close);
  return draft;
}

function sea(w: Opera, draft: Orders): Orders {
  const { hero } = w;
  // Over a line of leaping boards it goes only while no ball is near.
  if (hero.on?.tag === "roof") {
    const on = pathAt(w.level, w.s + 1.2);
    const risky = THUNDER.lanes.some((z, lane) => {
      const { at, in: soon } = ballAt(lane, w.dream);
      const crosses = Math.min(Math.abs(on.z - z), Math.abs(hero.z - z)) < 1.1;
      return crosses && ((at !== null && Math.abs(at.x - hero.x) < 5) || (at === null && soon < 0.8 && (lane % 2 ? hero.x > -24 : hero.x < -32)));
    });
    const inLine = THUNDER.lanes.some((z) => Math.abs(hero.z - z) < 1.05);
    return risky && !inLine && !w.foes.length ? stands(draft) : draft;
  }
  if (w.foes.length || w.s > S.noises) return draft;
  // Carried past the gangway by a wave: around the corner of the ship and up again.
  const beside = Math.abs(hero.x - SHIP.x) > 0.5 && hero.on?.tag === "sea" && hero.z < SHIP.z + SHIP.hd + 2.2 && hero.z > SHIP.z - SHIP.hd - 2.2;
  if (beside) {
    // At either end up the gangway of that end; along her side first to the end that he needs: before the fight where he comes on board, after it where he leaves.
    const over = hero.z - SHIP.z;
    if (Math.abs(over) > SHIP.hd) return walks(w, draft, { x: SHIP.x, z: SHIP.z + Math.sign(over) * (SHIP.hd + 2.6) });
    return walks(w, draft, { x: hero.x, z: SHIP.z + (isDone(w, "shipwreck") ? -1 : 1) * (SHIP.hd + 2) });
  }
  if (isOn(w, "shipwreck")) return draft;
  // It steps over a row only while both its crests stay away for as long as that takes.
  const next = WAVES.findIndex(({ z, r }) => hero.z > z + r && hero.z - z < 2.1);
  if (next < 0) return walks(w, draft, pathAt(w.level, w.s + 1.4));
  const { r, z } = WAVES[next]!;
  const takes = (hero.z - z + r + 0.4) / 4.6;
  const x = pathAt(w.level, w.s + 1.4).x;
  const free = [0.1, 0.4, 0.7, 1].every((k) => crestsAt(next, w.dream + takes * k).every((crest) => Math.abs(crest.x - x) > r + 0.75));
  if (free) return walks(w, draft, { x, z: z - 3 });
  return walks(w, draft, { x, z: z + r + 0.75 });
}

function above(w: Opera, draft: Orders): Orders {
  const { hero } = w;
  const knot = w.bolts.find(({ kind }) => kind === "knot");
  if (knot && isOn(w, "silent-scream")) return aimed(w, draft, knot);
  // Over the bridge it runs, whoever hangs above it.
  if (isOn(w, "ropes")) return walks(w, { ...draft, dodge: false }, pathAt(w.level, w.s + 2));
  if (hero.on?.mover === "plate" && !isDone(w, "counterweight")) return walks(w, draft, PLATE);
  return draft;
}
