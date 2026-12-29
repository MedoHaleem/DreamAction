import { meeting } from "../meets/street";
import { kindOf } from "../bars";
import type { Level } from "../world";
import { BEATS, GIFTS, PART, PARTS } from "./street-beats";
import { comeOut, guardOf, isPast, isQuiet, running, say, type Street, type StreetOwn } from "./street-common";
import { comeNear, seek } from "./street-near";
import { freshPale, stepPale } from "./street-pale";
import { pilot } from "./street-pilot";
import { ALLEY, CANVAS, DOGS, PAVING, put, STEPS, STREET, STROKES, TERRACE, TERRACE_LONG, WIPED, YARD } from "./street-plan";
import { freshSchool, resumeSchool, stepSchool } from "./street-school";
import { freshSquare, stepSquare, wipeSquare } from "./street-square";
import { brush, close, draw, dusk, fade, hang, paint, pose, shred, show, spineOf, stray, tear, WAITS, wake } from "./street-town";
import { NEXT_FLOORS, NEXT_OFF, NEXT_WALLS, WAY } from "./street-way";
import { freshWest, resumeWest, stepWest, turnWhite, WEST_HOLDS } from "./street-west";
import { alongSpine, bite, moveWhite, onSpine, type White, WHITE } from "./street-white";
import { freshYard, stepYard } from "./street-yard";

/**
 * The Erased Street. Everything can be taken away, and what is painted twice stays: first things are wiped, then he puts
 * them back, then he is wiped himself. Each stretch has its rules in a file of its own; here they are joined.
 */

/** How far the white may come before a beat is done: he always keeps room to stand and fight. */
const HOLDS: readonly (readonly [beat: string, far: number])[] = [
  ["faceless", spineOf(CANVAS, 17)], ["cover", spineOf(STREET, 3)], ["dogs", spineOf(STREET, 52)], ["taken", spineOf(STREET, 63)], ["own", spineOf(STREET, 46)],
  ["sheets", spineOf(ALLEY, 0.5)], ["quiet", spineOf(YARD, -2)], ["gone", spineOf(YARD, 1)], ["terrace", spineOf(TERRACE, -2)], ["chair", spineOf(TERRACE, TERRACE_LONG - 0.6)],
];
const RUN_ENDS = spineOf(STREET, 47.5);
const holdOf = (w: Street): number => (w.own.white.line === "west" ? WEST_HOLDS : HOLDS).find(([beat]) => !isPast(w, beat))?.[1] ?? w.own.white.front;

/** Deeper into the street they rest for a shorter while between two attacks: most of all from the school's yard to its roof, so that the last square is not the only hard one. */
const HURRIES = { most: 8, by: PART.yard, last: 4 };
function hurry(w: Street, dt: number): void {
  const much = w.part >= PART.coffee ? HURRIES.last : HURRIES.most * Math.min(1, w.part / HURRIES.by);
  for (const foe of w.foes) if (foe.mood === "rest" && !kindOf(foe).boss) foe.t += dt * much;
}

export const street: Level<StreetOwn> = {
  name: "street",
  title: "The Erased Street",
  about: "Someone is painting Ustaz Kamal's street out of existence. Follow the wet brushstrokes and reclaim what's been erased.",
  parts: PARTS,
  path: WAY,
  floors: NEXT_FLOORS,
  walls: NEXT_WALLS,
  movers: {
    white: onSpine(0),
    "white-left": { ...put(TERRACE, WHITE.sides[0], TERRACE_LONG / 2), turn: TERRACE.turn - Math.PI / 2 },
    "white-right": { ...put(TERRACE, -WHITE.sides[0], TERRACE_LONG / 2), turn: TERRACE.turn + Math.PI / 2 },
  },
  off: [...STROKES.map(({ id }) => id), "street-1", "street-2", ...PAVING.map(({ id }) => id), ...STEPS.map(({ id }) => id), "round", ...NEXT_OFF],
  gifts: GIFTS,
  meeting,
  beats: BEATS,
  calls: ["hound", "teeth"],
  rules: {
    create(w) {
      const past = w.part > PART.white;
      if (w.part > PART.yard) for (const { id } of STEPS) w.off.delete(id);
      if (past) for (const id of [...STROKES.map((one) => one.id), "street-1"]) w.off.delete(id);
      const { x, y, z } = w.hero;
      const white: White = { front: 0, speed: 0, sides: WHITE.sides[0], ring: WHITE.ring[0], islands: [], gathers: null, runs: false, inside: 0 };
      const own: StreetOwn = {
        white, drawn: past ? Infinity : 4, buckets: [], hung: false, pails: [], chalk: DOGS.map(() => "drawn"), ready: WAITS, brushes: new Map(), flying: new Map(), fired: 0, holes: {}, was: { x, y, z }, due: [], strays: new Map(),
        pale: freshPale(), west: freshWest(), square: freshSquare(), school: freshSchool(), yard: freshYard(),
      };
      w.own = own;
      if (isPast(w, "taken") && !isPast(w, "windows")) white.line = "west";
      white.front = Math.min(alongSpine(w.hero, white.line) - WHITE.behind, holdOf(w));
      turnWhite(w);
      resumeWest(w);
      resumeSchool(w);
      // What it had passed before he began this part is long gone.
      if (white.line !== "west") for (const wall of WIPED) if (alongSpine(wall) < white.front) w.off.add(wall.id!);
      wipeSquare(w);
      GIFTS.forEach(({ from }, i) => {
        if (from && w.beats[from]!.begun === null) w.taken.add(i);
      });
      pose(w);
      return own;
    },
    step(w, dt) {
      const { own } = w;
      const before = own.was;
      const shot = w.fired > own.fired;
      turnWhite(w);
      draw(w, dt);
      for (const foe of w.foes) foe.guard ??= guardOf(w, foe);
      show(w);
      brush(w, dt);
      paint(w);
      wake(w, before);
      stepWest(w, dt, shot);
      tear(w);
      hang(w);
      dusk(w);
      shred(w, dt);
      stepSquare(w, dt);
      stepSchool(w, dt);
      stepYard(w, dt);
      stepPale(w, own.pale, dt);
      hurry(w, dt);
      comeNear(w);
      comeOut(w);
      stray(w, dt);
      seek(w, dt);
      wipeSquare(w);
      GIFTS.forEach(({ from }, i) => {
        if (!from || w.beats[from]!.begun === null || w.flags.has(`gift ${i}`)) return;
        w.flags.add(`gift ${i}`);
        w.taken.delete(i);
      });
      if (running(w, "run") && !w.flags.has("leapt")) {
        w.flags.add("leapt");
        own.white.gathers = WHITE.gathers;
        say(w, "white-gathers", onSpine(own.white.front));
      }
      // Only the Chair's fight does not hold it: then it takes the terrace, and leaves him the round square.
      const waits = w.time < WHITE.starts || w.level.beats.some(({ id }) => id !== "chair" && running(w, id) && !isQuiet(w, id));
      moveWhite(w, own.white, dt, { far: Math.max(holdOf(w), own.white.front), waits, runTo: RUN_ENDS });
      close(w, dt);
      fade(w);
      bite(w, own.white, dt);
      pose(w);
    },
  },
  pilot,
};
