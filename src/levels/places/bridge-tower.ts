import type { Orders } from "../../arena/banisher";
import { stun } from "../foes/night-terror";
import { type Beat, clamp, flatGap, type Floor, type Gift, headingTo, isClear, layZone, type Leap, near, pathAt, setBack, type Spot, turnTo, type Wall, type World } from "../world";
import { type BridgeOwn, isOpen, JAM, ofBeat, PART, say } from "./bridge-plan";
import { at, round, stairAt, TOWER } from "./bridge-way";

/**
 * The lighthouse: the keeper's rock, a stair that winds once round the tower while the Leviathan does the same, and the gallery
 * with the lamp in its middle, where a Diver has come to put the light out.
 *
 * Floors that go: `turn-0` to `turn-9`, the stair, one after another behind him. Walls that go: `wire-gate`.
 * Zones: `stone`, one that starts out of the wall. Its lamp turns once in nine seconds, all through the night, until he
 * turns it to the far gate himself: `own.tower.beam` is its heading.
 * It says: `tower-squeezed`, `stone-out`, `turn-falls`, `beam-blinds` (him, or the Diver), `beam-turned`.
 */

const TURNS = 10;
const EACH = (TOWER.to - TOWER.from) / TURNS;
const rad = (degrees: number): number => (degrees * Math.PI) / 180;
/** The hole in the gallery through which the stair comes up. */
export const HOLE = { from: 60, to: TOWER.to - 360 } as const;
/** Iron posts that carry the gallery's roof. */
export const POSTS: readonly { degrees: number; r: number }[] = [{ degrees: 188, r: 6.7 }, { degrees: 250, r: 6.7 }, { degrees: 312, r: 6.7 }, { degrees: 20, r: 6.7 }];
/** Where its back lies across the stair. */
export const BACKS: readonly number[] = [262, 384];
const HURDLE = { hw: 0.3, high: 0.62, before: 10, after: 12 } as const;
/** The champion's health: 1.6 times that of any other Diver. */
const CHAMPION = 288;
/** Seconds: from its first grip the steps go after him at so many degrees a second; a stone comes every so often. */
export const SQUEEZE = { waits: 1.4, chases: 30, holds: 1.1, stones: 1.7, warn: 0.85, r: 0.95, damage: 9 } as const;
export const BEAM = { every: 9, half: 0.11, blinds: 1.3, stuns: 1.7, up: 1.6, turns: 6 } as const;
/** From the tower to the jammed gate. */
export const TO_GATE = headingTo(TOWER, JAM);

const across = (degrees: number): Wall => {
  const { x, z } = round(degrees, (TOWER.wall + TOWER.out) / 2, 0);
  return { shape: "box", x, z, hw: HURDLE.hw, hd: (TOWER.out - TOWER.wall) / 2, turn: rad(degrees), low: stairAt(degrees) - 0.3, high: stairAt(degrees) + HURDLE.high, tag: "back", see: true };
};
export const towerFloors: readonly Floor[] = [
  { shape: "ring", x: TOWER.x, z: TOWER.z, r0: TOWER.wall - 0.1, r1: TOWER.rock, y: TOWER.foot, tag: "rock" },
  ...Array.from({ length: TURNS }, (_, i): Floor => ({
    shape: "ring", id: `turn-${i}`, x: TOWER.x, z: TOWER.z, r0: TOWER.wall, r1: TOWER.out, from: rad(TOWER.from + EACH * i), to: rad(TOWER.from + EACH * (i + 1)), y: stairAt(TOWER.from + EACH * i), rise: (TOWER.top - TOWER.foot) / TURNS, tag: "stair",
  })),
  { shape: "ring", x: TOWER.x, z: TOWER.z, r0: TOWER.lamp - 0.1, r1: TOWER.walk, y: TOWER.top, tag: "gallery" },
  { shape: "ring", x: TOWER.x, z: TOWER.z, r0: TOWER.walk - 0.1, r1: TOWER.rim, from: rad(HOLE.to), to: rad(HOLE.from + 360), y: TOWER.top, tag: "gallery" },
];
export const towerWalls: readonly Wall[] = [
  { shape: "post", x: TOWER.x, z: TOWER.z, r: TOWER.wall, low: -3, high: TOWER.top - 0.1, tag: "tower" },
  { shape: "post", x: TOWER.x, z: TOWER.z, r: TOWER.lamp, low: TOWER.top - 0.1, high: TOWER.top + 3.4, tag: "lamp-house" },
  ...POSTS.map(({ degrees, r }): Wall => ({ shape: "post", ...round(degrees, r, 0), r: 0.27, low: TOWER.top, high: TOWER.top + 3, tag: "post" })),
  ...BACKS.map(across),
  { shape: "box", ...round(270, TOWER.rim, 0), hw: 1.6, hd: 0.08, turn: rad(270), low: TOWER.top, high: TOWER.top + 1.2, see: true, tag: "gate", id: "wire-gate" },
];
/** Over the back of the serpent, where it lies across the steps. */
export const towerLeaps: readonly Leap[] = BACKS.map((degrees) => {
  const [from, to] = [degrees - HURDLE.before, degrees + HURDLE.after];
  return { from: round(from, TOWER.stair, stairAt(from)), to: round(to, TOWER.stair, stairAt(to)), wide: 1.7, lasts: 0.55, high: 0.7 };
});
export const towerGifts: readonly Gift[] = [{ what: "heart", ...round(128, 8.7, TOWER.foot) }, { what: "star", ...round(330, 3.2, TOWER.top) }];
export const towerBeats: readonly Beat[] = [
  { id: "wet-boots", part: PART.tower, at: at("rock"), idea: "The keeper's rock: nets, a bench, a kettle still warm. Prints of lead boots go up the outer stair, full of water, and none come down.", says: "Wet boot prints climb the lighthouse stair—none lead back down.", until: { reach: at("stair", 1.5) } },
  { id: "squeezed", part: PART.tower, after: "wet-boots", at: at("stair", 1.5), idea: "The stair winds once round the tower, and so does the Leviathan. It draws tight: stones start out of the wall, the steps behind him go, and where its back crosses the stair he leaps over it.", says: "It's crushing the tower! Sprint up and leap over its coils.", until: { reach: at("gallery", -1) } },
  {
    id: "who-put-it-out", part: PART.gallery, after: "squeezed", at: at("gallery", 0.8), idea: "Champion: a Diver who can stand more, on a round gallery with the lamp in the middle. Every nine seconds the beam comes round and blinds whoever has no post between it and himself, him as well.", says: "Duck behind an iron post when the beam sweeps past.",
    comes: [{ who: "diver", ...round(290, 6.4, TOWER.top), after: 0.4, own: { health: CHAMPION } }, { who: "cloche", ...round(200, 6.6, TOWER.top), after: 3 }, { who: "cloche", ...round(30, 6, TOWER.top), after: 8 }, { who: "cloche", ...round(120, 6.4, TOWER.top), after: 15, left: 2 }],
  },
  { id: "all-of-it", part: PART.gallery, after: "who-put-it-out", idea: "From up here he sees the whole way: the cars, the gap, the span, the drowned deck, the gate. The lamp turns until its beam lies on the gate, and there it stays.", says: "The lantern locks onto the far gate—your road is lit.", until: { seconds: 9 }, then: { removes: ["wire-gate"] } },
];

export interface TowerOwn {
  /** Which way the lamp shines, in radians, and seconds since he began to turn it, or null. */
  beam: number;
  rests: number | null;
  /** Seconds since it drew tight, how far the falling steps have come in degrees, and until the next stone. */
  t: number;
  front: number;
  stone: number;
  /** For each turn of the stair the seconds since it cracked, or null. */
  cracks: (number | null)[];
  /** Seconds for which the beam blinds nobody again. */
  calm: number;
}
export const towerOwn = (part: number): TowerOwn => ({ beam: part > PART.gallery ? TO_GATE : 2, rests: part > PART.gallery ? 99 : null, t: 0, front: TOWER.from, stone: 1, cracks: Array.from({ length: TURNS }, () => null), calm: 0 });

/** How far up the stair he is, in degrees; only while he is on it. */
function climbed(hero: Spot): number {
  const turn = (((Math.atan2(hero.x - TOWER.x, hero.z - TOWER.z) * 180) / Math.PI - TOWER.from) % 360 + 360) % 360;
  return TOWER.from + turn;
}
export function moveTower(w: World<BridgeOwn>, dt: number): void {
  const { tower } = w.own;
  turnsLamp(w, dt);
  if (w.part !== PART.tower && w.part !== PART.gallery) return;
  for (const [i, t] of tower.cracks.entries()) {
    if (t === null || w.off.has(`turn-${i}`)) continue;
    tower.cracks[i] = t + dt;
    if (t + dt < SQUEEZE.holds) continue;
    w.off.add(`turn-${i}`);
    say(w, "turn-falls", round(TOWER.from + EACH * (i + 0.5), TOWER.stair, stairAt(TOWER.from + EACH * (i + 0.5))));
  }
  // Below the steps that have gone there is no way up any more: whoever has come down there stands on the next that still holds. He has not fallen far: it costs him nothing.
  if (w.hero.on?.tag === "rock" && w.off.has("turn-0")) {
    const holds = tower.cracks.indexOf(null);
    const next = TOWER.from + EACH * (holds + 0.3);
    setBack(w, holds < 0 ? pathAt(w.level, at("gallery", 0.8)) : round(next, TOWER.stair, stairAt(next)), 0);
  }
  if (isOpen(w, "squeezed")) squeezes(w, dt);
  if (w.part !== PART.gallery || w.hero.on?.tag !== "gallery") return;
  // Nobody goes down again: the rest of the stair follows. And the way passes under itself here, so what he has come is told anew.
  tower.cracks = tower.cracks.map((t) => t ?? 0);
  if (w.s < at("gallery")) w.s = at("gallery", 8);
}

function squeezes(w: World<BridgeOwn>, dt: number): void {
  const { hero, own: { tower } } = w;
  if (tower.t === 0) say(w, "tower-squeezed", { x: TOWER.x, y: 2, z: TOWER.z });
  tower.t += dt;
  const on = hero.on?.tag === "stair" || (hero.leap !== null && hero.y > TOWER.foot + 0.6);
  if (!on) return;
  const here = climbed(hero);
  // The steps go after him: never far behind, and not faster than somebody who keeps running.
  if (tower.t > SQUEEZE.waits) tower.front = Math.max(tower.front + SQUEEZE.chases * dt, here - 150);
  const last = Math.floor((tower.front - TOWER.from) / EACH);
  for (let i = 0; i < Math.min(last, TURNS - 1); i++) tower.cracks[i] ??= 0;
  // Whoever goes down with one comes out on the next that still holds.
  const own = clamp(Math.floor((here - TOWER.from) / EACH), 0, TURNS - 1);
  const safe = tower.cracks.findIndex((t, i) => i >= own && t === null);
  const next = TOWER.from + EACH * ((safe < 0 ? TURNS - 1 : safe) + (safe === own ? 0.5 : 0.3));
  hero.steady = { ...round(next, TOWER.stair, stairAt(next)), yaw: rad(next + 90) };
  if ((tower.stone -= dt) > 0 || hero.leap) return;
  tower.stone = SQUEEZE.stones;
  // Where he will be if he goes on without looking.
  const ahead = Math.min(TOWER.to - 12, here + 26);
  if (BACKS.some((degrees) => Math.abs(degrees - ahead) < 16)) return;
  const spot = round(ahead, chanceSide(tower) ? 5.5 : 6.9, stairAt(ahead));
  layZone(w, null, spot, { kind: "stone", r: SQUEEZE.r, warn: SQUEEZE.warn, lasts: 0.3, damage: SQUEEZE.damage, tall: 2, push: 3 });
  say(w, "stone-out", { ...spot, y: spot.y + 1.6 });
}
/** Now at the wall and now at the rope, so that there is always a side to pass on. */
const chanceSide = ({ t }: TowerOwn): boolean => Math.floor(t / SQUEEZE.stones) % 2 === 0;

function turnsLamp(w: World<BridgeOwn>, dt: number): void {
  const { hero, own: { tower } } = w;
  if (w.beats["who-put-it-out"]!.done !== null) {
    if (tower.rests === null) tower.rests = 0;
    const was = tower.rests;
    tower.rests += dt;
    tower.beam += turnTo(tower.beam, TO_GATE) * (1 - near(1, 0, 0.9, dt));
    if (was < BEAM.turns && tower.rests >= BEAM.turns) say(w, "beam-turned", round((TO_GATE * 180) / Math.PI, 2.4, TOWER.top + 1.6));
    return;
  }
  tower.beam += (dt / BEAM.every) * Math.PI * 2;
  tower.calm = Math.max(0, tower.calm - dt);
  if (!isOpen(w, "who-put-it-out")) return;
  const lit = (at: Spot): boolean => {
    const way = headingTo(TOWER, at);
    if (Math.abs(turnTo(way, tower.beam)) > BEAM.half) return false;
    const from = round((way * 180) / Math.PI, TOWER.lamp + 0.1, TOWER.top + BEAM.up);
    return isClear(w, [from.x, from.y, from.z], [at.x, at.y + BEAM.up, at.z]);
  };
  if (tower.calm === 0 && lit(hero)) {
    tower.calm = 2;
    hero.blurred = Math.max(hero.blurred, BEAM.blinds);
    say(w, "beam-blinds", { x: hero.x, y: hero.y + 1.6, z: hero.z });
  }
  for (const foe of ofBeat(w, "who-put-it-out")) if (foe.who === "diver" && foe.mood !== "stagger" && lit(foe)) {
    stun(foe, BEAM.stuns);
    say(w, "beam-blinds", { x: foe.x, y: foe.y + 1.9, z: foe.z });
  }
}

/** Up without a stop, in the middle of the steps, and past a stone on the side where it is not. */
export function pilotTower(w: World<BridgeOwn>, draft: Orders): Orders | null {
  const { hero } = w;
  if (w.part === PART.gallery && hero.on?.tag === "gallery") {
    const foes = ofBeat(w, "who-put-it-out");
    const done = w.beats["who-put-it-out"]!.done !== null;
    // Whoever is left stands behind the lamp: round it, on the side where the stair has left no hole. Later to the western gate.
    const hidden = foes.length > 0 && !foes.some((foe) => isClear(w, [hero.x, hero.y + 1.5, hero.z], [foe.x, foe.y + 0.9, foe.z]));
    if ((done && hero.x > TOWER.x - TOWER.rim + 0.6) || (hidden && !draft.dodge)) {
      const along = (at: Spot): number => (climbed(at) > HOLE.to + 360 ? climbed(at) - 360 : climbed(at));
      const [here, goal] = [along(hero), done ? 270 : along(foes[0]!)];
      const close = Math.abs(here - goal) < 14;
      const to = round(close ? goal : here + Math.sign(goal - here) * 24, close && done ? TOWER.rim + 0.4 : here > HOLE.from + 330 || here < HOLE.to + 10 ? 3.7 : 5.2, 0);
      const d = headingTo(hero, to) - draft.yaw;
      return { ...draft, ahead: Math.cos(d), right: -Math.sin(d), aim: false, dodge: false };
    }
  }
  if (w.part !== PART.tower || !isOpen(w, "squeezed") || (hero.on?.tag !== "stair" && w.s < at("stair"))) return null;
  const here = climbed(hero);
  const stone = w.zones.find((zone) => zone.kind === "stone" && Math.abs(climbed(zone) - here) < 32);
  const r = stone ? (flatGap(stone, TOWER) < TOWER.stair ? 7.4 : 5.1) : TOWER.stair;
  const to = round(Math.min(TOWER.to + 4, here + 14), r, 0);
  const d = headingTo(hero, to) - draft.yaw;
  return { ...draft, ahead: Math.cos(d), right: -Math.sin(d), aim: false, fire: false, dodge: false };
}
