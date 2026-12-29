import { castRay, footing } from "../ground";
import { flatGap, type Foe, headingTo, type Spot, turnTo } from "../world";
import { getUp, running, say, type Street } from "./street-common";
import { DEEP, VATS, west } from "./street-west-plan";
import { clearOf } from "./street-white";

/**
 * Who comes later in a fight comes out near him, by turns before him and at his side or behind him, so that nobody is shot on
 * a long way to him. Never nearer than `BY`, never out of a wall, over a hole or out of the white, and whoever comes out of
 * his sight is heard a moment before.
 */
const WALKS: ReadonlySet<string> = new Set(["hound", "teeth", "blank", "clacker"]);
/** These always come from where the plan has put them, unless he stands there. */
const STAYS: ReadonlySet<string> = new Set(["phone", "stitcher", "chimekeeper"]);
/** The fights that do so, and how many come from where the plan has put them first. */
const NEAR: Readonly<Record<string, number>> = { vat: 2, ceiling: 1, sweeper: 1, turpentine: 0, sheets: 2, blue: 0, map: 0, shadow: 1, strings: 2, bell: 3 };
const TURNS = 16;
/** So many may still stand above its `left` when its place is chosen: one blast can fell several of them. */
const SOON = 4;
/** Metres from him: a dodge and a half. */
const BY = 4.6;
const SEEKS: ReadonlySet<string> = new Set([...WALKS, "phone", "washing", "formalin", "stitcher"]);

export function comeNear(w: Street): void {
  const { hero } = w;
  for (const { id, comes } of w.level.beats) {
    if (!comes || !running(w, id)) continue;
    const first = NEAR[id] ?? Infinity;
    const { queue, begun } = w.beats[id]!;
    const all = comes.length;
    const there = w.foes.filter((foe) => foe.beat === id).length;
    for (const [k, one] of queue.entries()) {
      const nth = all - queue.length + k;
      if (id === "vat" && one.who === "washing" && flatGap(one, hero) < BY) {
        // A cloth does not climb out of the vat he stands at: it takes the one that is farthest from him.
        queue[k] = { ...one, ...VATS.map(({ side, forth }) => west(side, forth, DEEP + 1.2)).reduce((a, b) => (flatGap(b, hero) > flatGap(a, hero) ? b : a)) };
        continue;
      }
      if (!(WALKS.has(one.who) || STAYS.has(one.who)) || (one.after ?? 0) > w.time - begun! + 0.9 || there > (one.left ?? Infinity) + SOON) continue;
      // He goes on while it waits: it is put elsewhere again as soon as he has come too near.
      const gap = flatGap(one, hero);
      if (gap > BY - 0.4 && gap < BY + 1 && Math.abs((one.y ?? 0) - hero.y) < 0.9) continue;
      // Whoever comes from where the plan has put it does so unless he stands there.
      if ((nth < first || STAYS.has(one.who)) && (gap >= BY - 0.4 || Math.abs((one.y ?? 0) - hero.y) > 2)) continue;
      const at = placeBy(w, (nth % 4 < 2 ? 1 : -1) * (nth % 2 ? 0.7 : 2.3));
      if (!at) {
        // No room just now, and he stands where it wanted to get up: it waits, as long as he has somebody else to fight.
        if (gap < BY - 0.4 && there > 0) queue[k] = { ...one, after: w.time - begun! + 0.3 };
        continue;
      }
      // The plan itself stays as it is: only this night's list is changed.
      queue[k] = { ...one, ...at };
      const heard = `near ${id} ${nth}`;
      if (Math.abs(turnTo(hero.yaw, headingTo(hero, at))) > 1 && there <= (one.left ?? Infinity) + 1 && !w.flags.has(heard)) {
        w.flags.add(heard);
        say(w, "growls", at);
      }
    }
  }
}
/** A place beside him that he can see from where he stands, as near as may be to `turn` from the way he looks; further off where there is no room. */
const placeBy = (w: Street, turn: number): Spot | null => placeAt(w, turn, BY) ?? placeAt(w, turn, BY * 1.5) ?? placeAt(w, turn, BY * 2);
function placeAt(w: Street, turn: number, far: number): Spot | null {
  const { hero } = w;
  for (let i = 0; i < TURNS; i++) {
    const way = hero.yaw + turn + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * ((Math.PI * 2) / TURNS);
    const at = { x: hero.x + Math.sin(way) * far, z: hero.z + Math.cos(way) * far };
    const under = footing(w, { ...at, y: hero.y + 0.6 }, 0.4);
    if (!under || Math.abs(under.y - hero.y) > 0.9 || clearOf(w.own.white, at) < 1) continue;
    if (isOpen(w, { ...at, y: under.y })) return { x: at.x, y: under.y, z: at.z };
  }
  return null;
}
/** Nothing between them, not even bars that one can see through: a gate would hold it off for good. */
const isOpen = (w: Street, { x, y, z }: Spot): boolean => [1, 0.45].every((high) => {
  const { hero } = w;
  const way = [x - hero.x, y - hero.y, z - hero.z] as const;
  const far = Math.hypot(...way);
  return far < 0.1 || castRay(w, [hero.x, hero.y + high, hero.z], [way[0] / far, way[1] / far, way[2] / far], far, { solid: true }).what === null;
});

/** Seconds for which nothing has happened between each of them and him, and its health at the last blow. */
const IDLE = new WeakMap<Foe, { since: number; health: number }>();
const HIDDEN = 7;
const BUSY: ReadonlySet<string> = new Set(["rise", "held", "windup", "lunge"]);
/**
 * Whoever has got behind a shut door, or has fallen down where he is not, does not keep him waiting: it gets up near him. Being
 * seen for a moment does not count, for one that sways at a corner would be seen again and again; but it only goes while he
 * does not see it.
 */
export function seek(w: Street, dt: number): void {
  if (!w.hero.on) return;
  for (const foe of w.foes) {
    if (!(foe.beat in NEAR) || !SEEKS.has(foe.who)) continue;
    const idle = IDLE.get(foe) ?? { since: 0, health: foe.health };
    IDLE.set(foe, idle);
    const open = isOpen(w, foe);
    if (BUSY.has(foe.mood) || foe.health !== idle.health) Object.assign(idle, { since: 0, health: foe.health });
    else idle.since += open ? dt * 0.3 : dt;
    if (idle.since < HIDDEN || open) continue;
    const at = placeBy(w, 0.7);
    if (!at) continue;
    idle.since = 0;
    getUp(w, foe, at);
  }
}
