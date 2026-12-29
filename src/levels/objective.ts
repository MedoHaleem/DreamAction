import { FOES } from "./foes";
import { barOf, isBetween, kindOf, tuneOf } from "./bars";
import { TASKS } from "./tasks";
import { type Beat, type Foe, isClear, lengthOf, pathAt, type Spot, type World } from "./world";

/** What he has to do now and where, for the pause screen and the waypoint. It only looks at the rules and changes nothing. */
export interface Objective {
  /** A boss to fell, nightmares to clear, a task of the level, or simply the way on. */
  kind: "boss" | "fight" | "task" | "go";
  does: string;
  /** What the beat said as it began, for whoever missed it. */
  says: string | null;
  /** Where the waypoint stands, over a head or over the floor; null when there is nowhere to go. */
  at: Spot | null;
  /** Metres to go: along the way for `go`, straight on for all others. */
  far: number;
}

/** Metres along the way at which the waypoint may stand: the furthest that he can see from here. */
const AHEAD = [18, 14, 10, 7, 4.5] as const;
/** How far away a mark that can be shot may be and still belong to what he does now. */
const MARKS = 60;
/** How high a waypoint stands over a floor, and at most over a nightmare's feet. */
const OVER = { floor: 1.3, foe: 3.4 } as const;

const gapTo = ({ hero }: World, at: Spot): number => Math.hypot(at.x - hero.x, at.y - hero.y, at.z - hero.z);
const nearest = <T extends Spot>(w: World, list: readonly T[]): T | undefined => [...list].sort((a, b) => gapTo(w, a) - gapTo(w, b))[0];
const over = (foe: Foe): Spot => ({ x: foe.x, y: foe.y + Math.min(OVER.foe, tuneOf(foe).tall + 0.4), z: foe.z });

/** The way to the next part, seen from where he is. */
function onward(w: World): Pick<Objective, "at" | "far"> {
  const goal = w.level.parts[w.part + 1]?.at ?? 0;
  const end = goal > w.s ? goal : lengthOf(w.level);
  const eye = [w.hero.x, w.hero.y + 1.6, w.hero.z] as const;
  const places = AHEAD.map((far) => pathAt(w.level, Math.min(end, w.s + far)));
  const { x, y, z } = places.find((at) => isClear(w, [...eye], [at.x, at.y + OVER.floor, at.z])) ?? places.at(-1)!;
  return { at: { x, y: y + OVER.floor, z }, far: Math.max(0, end - w.s) };
}
const goOn = (w: World): string => {
  const next = w.level.parts[w.part + 1];
  return next ? `Advance to ${next.name}` : "Press onward to the end";
};

/** What the beat he is in wants of him. A beat that only waits for metres or seconds wants nothing but that he goes on. */
function wanted(w: World, beat: Beat): Omit<Objective, "says"> | null {
  const mine = w.foes.filter((foe) => foe.beat === beat.id);
  if (beat.until === undefined) {
    const { queue } = w.beats[beat.id]!;
    const left = mine.length + queue.length;
    if (!left) return null;
    const first = nearest(w, mine);
    const coming = queue[0];
    const at = first ? over(first) : { x: coming!.x, y: (coming!.y ?? w.hero.y) + OVER.floor, z: coming!.z };
    return { kind: "fight", does: left === 1 ? "Banish the last nightmare" : `Banish the remaining nightmares (${left} left)`, at, far: gapTo(w, first ?? at) };
  }
  if (beat.until === "now" || !("flag" in beat.until)) return null;
  const task = TASKS[w.level.name][beat.id];
  if (!task) return null;
  const { does } = task;
  if (task.onward) return { kind: "task", does, ...onward(w) };
  if (task.at) {
    const at = task.at(w);
    return { kind: "task", does, at: at && { ...at, y: at.y + OVER.floor }, far: at ? gapTo(w, at) : 0 };
  }
  // Whatever hangs in a level to be shot was thrown by nobody.
  const marks = w.bolts.filter((bolt) => bolt.by < 0 && bolt.health !== null && (!task.aims || bolt.kind === task.aims) && gapTo(w, bolt) < MARKS);
  const mark = nearest(w, marks);
  if (mark) return { kind: "task", does, at: { x: mark.x, y: mark.y + mark.r + 0.3, z: mark.z }, far: gapTo(w, mark) };
  const foe = nearest(w, mine);
  return foe ? { kind: "task", does, at: over(foe), far: gapTo(w, foe) } : { kind: "task", does, ...onward(w) };
}

/** Null once the level is won or lost. */
export function objectiveOf(w: World): Objective | null {
  if (w.over || w.won !== null) return null;
  const open = w.level.beats.filter(({ id }) => w.beats[id]!.begun !== null && w.beats[id]!.done === null);
  const said = open.filter(({ says }) => says).at(-1)?.says ?? null;
  const boss = w.foes.find((foe) => kindOf(foe).boss);
  if (boss && !isBetween(boss)) return { kind: "boss", does: `Defeat ${barOf(boss).title}`, says: said, at: over(boss), far: gapTo(w, boss) };
  for (const beat of open) {
    const found = wanted(w, beat);
    if (found) return { ...found, says: beat.says ?? null };
  }
  // One that is announced and not there yet: also while its bar is empty and its next form has not come.
  const arrives = open.flatMap(({ comes = [] }) => comes).find(({ who }) => FOES[who].boss);
  if (boss || arrives) return { kind: "boss", does: boss ? "Brace yourself — it isn't over yet" : `Defeat ${FOES[arrives!.who].boss!.title}`, says: said, at: null, far: 0 };
  return { kind: "go", does: goOn(w), says: said, ...onward(w) };
}
